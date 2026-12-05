/**
 * LDAP sign-in as a Better Auth plugin, so the session it creates is an ordinary Better Auth session: `auth.required()`,
 * sign-out, the disabled-account check and Better Auth's sign-in rate limit all apply to it unchanged.
 *
 *   POST /api/auth/sign-in/ldap   { username, password, rememberMe? }
 *
 * The plugin provider builds one per application and adds it to the application's `auth.plugins`; it reads the
 * settings and the directory through the runtime it is given, never through module state.
 */
import type { AuthContext, BetterAuthPlugin, User } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

import type { LdapSettings } from './config.js';
import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  describeDirectoryError,
  type DirectoryUser,
} from './directory/client.js';
import type { LdapLogger } from './logger.js';
import {
  LDAP_ERROR_CODES,
  ldapError,
  resolveLdapUser,
  type ResolvedLdapUser,
} from './users.js';

export const LDAP_PLUGIN_ID = 'ldap';
export const LDAP_SIGN_IN_PATH = '/sign-in/ldap';

/** What a sign-in hands to the application before the session is created. */
export interface LdapSignInEvent {
  readonly providerId: string;
  readonly user: ResolvedLdapUser['user'];
  readonly created: boolean;
  readonly linked: boolean;
  readonly directoryUser: DirectoryUser;
}

/** What the endpoint needs from the application. */
export interface LdapSignInRuntime {
  /** The current settings; read on every sign-in. */
  settings(): LdapSettings;
  authenticate(
    settings: LdapSettings,
    username: string,
    password: string,
  ): Promise<DirectoryUser>;
  /** Runs after the user is resolved and before the session exists. A throw refuses the sign-in. */
  beforeSession(event: LdapSignInEvent): Promise<void>;
  readonly logger: LdapLogger;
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

export function createLdapAuthPlugin(
  runtime: LdapSignInRuntime,
): BetterAuthPlugin {
  const { logger } = runtime;
  return {
    id: LDAP_PLUGIN_ID,
    endpoints: {
      signInLdap: createAuthEndpoint(
        LDAP_SIGN_IN_PATH,
        {
          method: 'POST',
          body: bodySchema,
          metadata: {
            openapi: {
              summary: 'Sign in with a directory account',
              description:
                'Signs in with an LDAP or Active Directory user name and password: the service account finds the user, then the password is checked by binding as that user. Answers 401 INVALID_USERNAME_OR_PASSWORD for every refusal by the directory, 503 LDAP_UNAVAILABLE when the directory cannot be used and 404 LDAP_SIGN_IN_DISABLED while LDAP sign-in is off.',
            },
          },
        },
        async (ctx) => {
          const settings = runtime.settings();
          if (!settings.enabled)
            throw ldapError('NOT_FOUND', 'LDAP_SIGN_IN_DISABLED');
          const username = ctx.body.username.trim();
          let directoryUser: DirectoryUser;
          try {
            directoryUser = await runtime.authenticate(
              settings,
              username,
              ctx.body.password,
            );
          } catch (error) {
            if (error instanceof DirectoryRefusedError) {
              logger.info(
                { username, reason: error.reason, detail: error.detail },
                'LDAP sign-in refused by the directory.',
              );
              throw invalidCredentials();
            }
            logger.error(
              {
                username,
                stage:
                  error instanceof DirectoryUnavailableError
                    ? error.stage
                    : 'unknown',
                reason: describeDirectoryError(error),
              },
              'LDAP sign-in could not use the directory.',
            );
            throw ldapError('SERVICE_UNAVAILABLE', 'LDAP_UNAVAILABLE');
          }

          const context = ctx.context as unknown as AuthContext;
          const resolved = await resolveLdapUser(
            context,
            settings,
            directoryUser,
            logger,
          );
          try {
            await runtime.beforeSession({
              providerId: settings.providerId,
              directoryUser,
              ...resolved,
            });
          } catch (error) {
            if (error instanceof APIError) throw error;
            logger.error(
              {
                userId: resolved.user.id,
                reason: error instanceof Error ? error.message : String(error),
              },
              'LDAP sign-in refused after the directory accepted it.',
            );
            throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
          }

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
          return ctx.json({
            redirect: false,
            token: session.token,
            user: userOutput(resolved.user),
          });
        },
      ),
    },
    $ERROR_CODES: LDAP_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}
