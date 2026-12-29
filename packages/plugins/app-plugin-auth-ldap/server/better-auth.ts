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
 *
 *   POST /api/auth/sign-in/ldap/<name>   the same, for the LDAP authenticator <name> (`authenticator.ts`)
 */
import type { ServiceContainer } from '@nocobase/service-provider';
import type { BetterAuthPlugin, User } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

import {
  LDAP_ENDPOINT_MARK,
  LDAP_PLUGIN_ID,
  type LdapSettings,
} from './config.js';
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

/** What signing in reads from and does with the request of a Better Auth endpoint. */
type SignInContext = Omit<Parameters<typeof setSessionCookie>[0], 'body'> & {
  readonly body: z.infer<typeof bodySchema>;
};

/**
 * Signs in with the user name and password of a request against the directory `settings` describe: the directory checks
 * the password, the local user is found, linked or created, and the session cookie is set.
 */
async function signInToDirectory(
  ctx: SignInContext,
  service: AuthLdapService,
  settings: LdapSettings,
): Promise<{
  readonly redirect: false;
  readonly user: Record<string, unknown>;
}> {
  const { logger } = service;
  const { providerId } = settings;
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
          providerId,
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
        providerId,
        username: logText(username),
        stage:
          error instanceof DirectoryUnavailableError ? error.stage : 'unknown',
        code,
      },
      'LDAP sign-in could not use the directory.',
    );
    throw ldapError('SERVICE_UNAVAILABLE', 'LDAP_UNAVAILABLE');
  }

  let resolved;
  try {
    resolved = await resolveLdapUser(
      settings,
      directoryUser,
      logger,
      service.userHooks(settings),
    );
  } catch (error) {
    // A refusal answers as such; anything else is a failure, which the transaction rolled back.
    if (!(error instanceof APIError))
      logger.error(
        { providerId, accountId: logText(directoryUser.id) },
        'LDAP sign-in failed while writing the user.',
      );
    throw error;
  }

  // From here the user, its link and its permission sets are committed. A session the authentication plugin's
  // hooks refuse now (a user disabled meanwhile, for example) leaves them as they are and answers the refusal.

  const dontRememberMe = ctx.body.rememberMe === false;
  const session = await ctx.context.internalAdapter.createSession(
    resolved.user.id,
    dontRememberMe,
  );
  if (!session)
    throw APIError.from('INTERNAL_SERVER_ERROR', {
      code: 'FAILED_TO_CREATE_SESSION',
      message: 'Failed to create session.',
    });
  await setSessionCookie(ctx, { session, user: resolved.user }, dontRememberMe);
  logger.info(
    { providerId, userId: resolved.user.id, created: resolved.created },
    'LDAP sign-in succeeded.',
  );
  await service.signedIn({
    providerId,
    directoryUser,
    ...resolved,
  });
  // The session travels in the cookie only; the body never carries its token.
  return { redirect: false, user: userOutput(resolved.user) };
}

/**
 * The sign-in endpoint of one LDAP authenticator, `POST /sign-in/ldap/<name>`, as a Better Auth plugin of its own.
 * Better Auth keeps plugins by id and endpoints by key, so both carry the name; otherwise the endpoint of one directory
 * would replace that of another.
 */
export function ldapAuthenticatorPlugin(
  name: string,
  service: AuthLdapService,
  settings: LdapSettings,
): BetterAuthPlugin {
  return {
    id: `${LDAP_PLUGIN_ID}-${name}`,
    endpoints: {
      [`signInLdap:${name}`]: createAuthEndpoint(
        `${LDAP_SIGN_IN_PATH}/${name}`,
        {
          method: 'POST',
          requireRequest: true,
          body: bodySchema,
          metadata: {
            noStore: true,
            openapi: {
              summary: `Sign in with a directory account of ${name}`,
              description: `Signs in with a user name and password of the directory the authenticator \`${name}\` connects to, and answers like \`${LDAP_SIGN_IN_PATH}\`.`,
            },
          },
        },
        async (ctx) =>
          ctx.json(await signInToDirectory(ctx, service, settings)),
      ),
    },
    $ERROR_CODES: LDAP_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}

/**
 * The LDAP sign-in endpoint, for the application's `auth.plugins` in `server/config/auth.ts`:
 *
 * ```ts
 * defineAuthConfig({ defaults: (runtime) => ({ plugins: [username(), apiKey(), ldap(runtime)] }) })
 * ```
 *
 * It answers according to the `ldap` configuration section of the application `runtime` belongs to, and `404` while
 * `ldap.enabled` is off or the plugin's server part is not registered there. Installed in any other application, it
 * answers `404 LDAP_SIGN_IN_DISABLED` there, before reaching any directory, and logs why when Better Auth is built.
 */
export function ldap(runtime: LdapPluginRuntime): BetterAuthPlugin {
  const serviceOf = (): AuthLdapService | undefined => {
    const container = runtime.app?.container;
    return container?.has(authLdapServiceToken)
      ? container.resolve(authLdapServiceToken)
      : undefined;
  };

  /**
   * Whether a Better Auth context belongs to the application this plugin was made for: its options hold the very
   * plugin object that application's authentication service was configured with. The per-request copies of the context
   * Better Auth makes without a fixed base URL copy the options shallowly, so they hold the same plugin objects.
   */
  const servesOwner = (context: {
    readonly options: { readonly plugins?: readonly unknown[] };
  }): boolean => {
    const container = runtime.app?.container;
    const configured: unknown = container?.has(authenticationToken)
      ? container.resolve(authenticationToken).plugin(LDAP_PLUGIN_ID)
      : undefined;
    const mine = (context.options.plugins ?? []).find((plugin) => {
      const endpoints: unknown =
        typeof plugin === 'object' && plugin !== null
          ? Reflect.get(plugin, 'endpoints')
          : undefined;
      return (
        typeof endpoints === 'object' &&
        endpoints !== null &&
        Reflect.get(endpoints, 'signInLdap') === signInLdap
      );
    });
    return configured !== undefined && configured === mine;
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
      // The Better Auth instance serving this request must be one of the application this plugin was made for. An
      // application with the LDAP server plugin already refuses to start otherwise; this also covers one without it.
      if (!servesOwner(ctx.context))
        throw ldapError('NOT_FOUND', 'LDAP_SIGN_IN_DISABLED');
      return ctx.json(await signInToDirectory(ctx, service, settings));
    },
  );
  // Functions survive the configuration's copies of plain objects, so the mark tells this endpoint from a plugin that
  // only shares the id. It answers which LDAP service the endpoint serves, so that an application can tell its own
  // ldap() from one made for another application or without a runtime.
  Object.defineProperty(signInLdap, LDAP_ENDPOINT_MARK, { value: serviceOf });
  return {
    id: LDAP_PLUGIN_ID,
    endpoints: { signInLdap },
    // Runs when a Better Auth instance is built with this plugin. It must not throw: Better Auth runs it in a promise
    // nobody awaits, so a throw would be an unhandled rejection. A foreign instance is reported here and refused by
    // the endpoint on every request.
    init: (context) => {
      if (!servesOwner(context))
        context.logger.error(
          'An ldap(runtime) plugin was installed in an application it was not made for; its LDAP sign-in answers 404 LDAP_SIGN_IN_DISABLED. Create it in each application’s own server/config/auth.ts as ldap(runtime), with the runtime defineAuthConfig({ defaults: (runtime) => … }) is given.',
        );
    },
    $ERROR_CODES: LDAP_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}
