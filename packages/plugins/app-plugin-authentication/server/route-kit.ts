import { getCookie } from 'hono/cookie';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { Auth, AuthEnv } from './auth.js';
import { actionAccess } from '@nocobase/authorization/core/access';
import { ApiError } from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
} from './tokens.js';

/** Authentication schemas used by the capabilities and settings endpoints. */
export * from './route-support/schemas.js';
/** Schemas of the authenticator endpoints and `GET /api/authentication/signIn`. */
export * from './route-support/authenticator-schemas.js';
/** Lists, changes and tests the authenticators. */
export { authenticatorAdministrationToken } from './authenticators/administration.js';
/** Texts in the language of a request. */
export { requestText } from './request-text.js';
/** How a connection test is recorded in the audit log. */
export { AUTHENTICATOR_TEST_AUDIT } from './audit.js';
/** The settings resource and session service for the authentication endpoints. */
export { AUTHENTICATION_SETTINGS_ID, authenticationToken } from './tokens.js';
/** Which credentials an authentication settings route takes. */
export { credentialRouteSecurity } from './auth.js';
/** The service that reads authentication settings and providers. */
export { authenticationSettingsServiceToken } from './settings-service.js';
/** Saves the settings the settings page changes. */
export { updateAuthenticationSettings } from './settings-configuration.js';

const denyAll =
  (doing: string): MiddlewareHandler =>
  () => {
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'AUTHENTICATION_SETTINGS_FORBIDDEN',
      domain: 'authentication',
      message: `${doing} the authentication settings requires the authorization plugin.`,
    });
  };

/**
 * Refuses a session that is not the browser's own: one an API key, a bearer token or an agent's credential stands for.
 * Install after `auth.required()` on a route only a signed-in person may use.
 */
export function requireBrowserSession(auth: Auth): MiddlewareHandler<AuthEnv> {
  return async (context, next) => {
    const current = context.get('auth');
    // Better Auth has verified the session; the cookie, `<token>.<signature>`, only has to be where it came from.
    const cookie = getCookie(context, await auth.sessionCookieName());
    if (
      !current ||
      current.credential ||
      !cookie?.startsWith(`${current.session.token}.`)
    )
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'AUTHENTICATION_BROWSER_SESSION_REQUIRED',
        domain: 'authentication',
        message: 'This operation requires a person signed in with the browser.',
      });
    await next();
  };
}

/** Resolves the settings grant lazily and denies access if no authorization plugin provides one. */
export function requireAuthenticationSettings(
  container: ServiceContainer,
): MiddlewareHandler {
  let access: MiddlewareHandler | undefined;
  return (context, next) => {
    access ??= container.has(authenticationSettingsAccessToken)
      ? container.resolve(authenticationSettingsAccessToken)
      : denyAll('Reading');
    return access(context, next);
  };
}

/** The `configure` grant in front of changing the settings, resolved like `requireAuthenticationSettings`. */
export function requireAuthenticationSettingsConfigure(
  container: ServiceContainer,
): MiddlewareHandler {
  let access: MiddlewareHandler | undefined;
  return (context, next) => {
    access ??= container.has(authenticationSettingsConfigureAccessToken)
      ? container.resolve(authenticationSettingsConfigureAccessToken)
      : denyAll('Changing');
    return access(context, next);
  };
}

interface AuthorizationVariables {
  readonly authz?: {
    can(check: ReturnType<typeof actionAccess>): Promise<boolean>;
  };
}

/** Whether the caller of a settings route may change the settings; the read grant has resolved their identity. */
export async function canConfigureAuthenticationSettings(context: {
  readonly var: object;
}): Promise<boolean> {
  const { authz } = context.var as AuthorizationVariables;
  return (
    (await authz?.can(actionAccess(AUTHENTICATION_SETTINGS_ID, 'configure'))) ??
    false
  );
}
