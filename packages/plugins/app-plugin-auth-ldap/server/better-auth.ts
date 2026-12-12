/**
 * LDAP sign-in as a Better Auth plugin, so the session it creates is an ordinary Better Auth session: `auth.required()`,
 * sign-out, the disabled-account check and Better Auth's sign-in rate limit all apply to it unchanged.
 *
 *   POST /api/auth/sign-in/ldap   { username, password, rememberMe? }
 *
 * The application adds it to `auth.plugins` with `ldap(runtime)`, beside `apiKey()` and the other Better Auth plugins
 * it composes. The endpoint reaches the LDAP service of that application through the runtime the configuration factory
 * is given, on every request, so there is no module state shared between applications in one process; the server
 * plugin's provider owns the service, its settings and its lifecycle.
 */
import type { ServiceContainer } from '@nocobase/service-provider';
import type { AuthContext, BetterAuthPlugin, User } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

import { LDAP_ENDPOINT_MARK, LDAP_PLUGIN_ID } from './config.js';
import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  describeDirectoryError,
  type DirectoryUser,
} from './directory/client.js';
import { logText } from './logger.js';
import type { AuthLdapService } from './service.js';
import { authLdapServiceToken } from './tokens.js';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { LDAP_ERROR_CODES, ldapError, resolveLdapUser } from './users.js';

export { LDAP_PLUGIN_ID };
export const LDAP_SIGN_IN_PATH = '/sign-in/ldap';

/**
 * What `ldap()` needs from the application: the runtime its configuration factories are given
 * (`defineAuthConfig({ defaults: (runtime) => … })`). The application is attached to it when it is created, before the
 * first request.
 */
export interface LdapPluginRuntime {
  readonly app?: {
    readonly container: Pick<ServiceContainer, 'has' | 'resolve'>;
  };
}

const bodySchema = z.object({
  username: z.string().max(MAX_USERNAME_LENGTH),
  // Not `.min(1)`: an empty password is refused like a wrong one, after it is logged as such.
  password: z.string().max(MAX_PASSWORD_LENGTH),
  rememberMe: z.boolean().optional(),
});

const invalidCredentials = (): APIError =>
  APIError.from('UNAUTHORIZED', {
    code: 'INVALID_USERNAME_OR_PASSWORD',
    message: 'Invalid username or password.',
  });

function userOutput(
  user: User & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? null,
    username: user.username ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * The LDAP sign-in endpoint, for the application's `auth.plugins` in `server/config/auth.ts`:
 *
 * ```ts
 * defineAuthConfig({ defaults: (runtime) => ({ plugins: [username(), apiKey(), ldap(runtime)] }) })
 * ```
 *
 * It answers according to the `ldap` configuration section of the application `runtime` belongs to, and `404` while
 * `ldap.enabled` is off or the plugin's server part is not registered.
 */
export function ldap(runtime: LdapPluginRuntime): BetterAuthPlugin {
  const serviceOf = (): AuthLdapService | undefined => {
    const container = runtime.app?.container;
    return container?.has(authLdapServiceToken)
      ? container.resolve(authLdapServiceToken)
      : undefined;
  };
  const servedByOwner = async (context: unknown): Promise<boolean> => {
    const container = runtime.app?.container;
    if (!container?.has(authenticationToken)) return false;
    // Each request gets its own endpoint context, but it shares the options object of the Better Auth instance.
    const own = await container
      .resolve(authenticationToken)
      .administrationContext();
    return (
      typeof context === 'object' &&
      context !== null &&
      Reflect.get(context, 'options') === own.options
    );
  };
  const signInLdap = createAuthEndpoint(
    LDAP_SIGN_IN_PATH,
    {
      method: 'POST',
      requireRequest: true,
      body: bodySchema,
      metadata: {
        noStore: true,
        openapi: {
          summary: 'Sign in with a directory account',
          description:
            'Signs in with an LDAP or Active Directory user name and password: the service account finds the user, then the password is checked by binding as that user. Sets the session cookie and returns the user; the session token is never returned. Answers 401 INVALID_USERNAME_OR_PASSWORD for every refusal by the directory, 503 LDAP_UNAVAILABLE when the directory cannot be used and 404 LDAP_SIGN_IN_DISABLED while LDAP sign-in is off.',
        },
      },
    },
    async (ctx) => {
      const service = serviceOf();
      const settings = service?.settings();
      if (!service || !settings?.enabled)
        throw ldapError('NOT_FOUND', 'LDAP_SIGN_IN_DISABLED');
      // The request must be served by the Better Auth instance of the application this endpoint was made for;
      // otherwise its service and the request's context belong to different applications.
      if (!(await servedByOwner(ctx.context)))
        throw ldapError('NOT_FOUND', 'LDAP_SIGN_IN_DISABLED');
      const { logger } = service;
      const username = ctx.body.username.trim();
      let directoryUser: DirectoryUser;
      try {
        directoryUser = await service.authenticate(
          settings,
          username,
          ctx.body.password,
        );
      } catch (error) {
        if (error instanceof DirectoryRefusedError) {
          logger.info(
            {
              username: logText(username),
              reason: error.reason,
              detail: logText(error.detail),
            },
            'LDAP sign-in refused by the directory.',
          );
          throw invalidCredentials();
        }
        const { code } = describeDirectoryError(error);
        logger.error(
          {
            username: logText(username),
            stage:
              error instanceof DirectoryUnavailableError
                ? error.stage
                : 'unknown',
            code,
          },
          'LDAP sign-in could not use the directory.',
        );
        throw ldapError('SERVICE_UNAVAILABLE', 'LDAP_UNAVAILABLE');
      }

      const context = ctx.context as unknown as AuthContext;
      let resolved;
      try {
        resolved = await resolveLdapUser(
          context,
          settings,
          directoryUser,
          logger,
          service.userHooks(settings),
        );
      } catch (error) {
        // A refusal answers as such; anything else is a failure, which the transaction rolled back.
        if (!(error instanceof APIError))
          logger.error(
            { accountId: logText(directoryUser.id) },
            'LDAP sign-in failed while writing the user.',
          );
        throw error;
      }

      // From here the user, its link and its permission sets are committed. A session the authentication plugin's
      // hooks refuse now (a user disabled meanwhile, for example) leaves them as they are and answers the refusal.

      const dontRememberMe = ctx.body.rememberMe === false;
      const session = await context.internalAdapter.createSession(
        resolved.user.id,
        dontRememberMe,
      );
      if (!session)
        throw APIError.from('INTERNAL_SERVER_ERROR', {
          code: 'FAILED_TO_CREATE_SESSION',
          message: 'Failed to create session.',
        });
      await setSessionCookie(
        ctx,
        { session, user: resolved.user },
        dontRememberMe,
      );
      logger.info(
        { userId: resolved.user.id, created: resolved.created },
        'LDAP sign-in succeeded.',
      );
      await service.signedIn({
        providerId: settings.providerId,
        directoryUser,
        ...resolved,
      });
      // The session travels in the cookie only; the body never carries its token.
      return ctx.json({
        redirect: false,
        user: userOutput(resolved.user),
      });
    },
  );
  // Functions survive the configuration's copies of plain objects, so the mark tells this endpoint from a plugin that
  // only shares the id. It answers which LDAP service the endpoint serves, so that an application can tell its own
  // ldap() from one made for another application or without a runtime.
  Object.defineProperty(signInLdap, LDAP_ENDPOINT_MARK, { value: serviceOf });
  return {
    id: LDAP_PLUGIN_ID,
    endpoints: { signInLdap },
    $ERROR_CODES: LDAP_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}
