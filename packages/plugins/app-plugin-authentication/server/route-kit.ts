import type { ServiceContainer } from '@nocobase/service-provider';
import { ApiError } from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';
import { authenticationSettingsAccessToken } from './tokens.js';

/** Authentication schemas used by the capabilities and settings endpoints. */
export * from './route-support/schemas.js';
/** The settings resource and session service for the authentication endpoints. */
export { AUTHENTICATION_SETTINGS_ID, authenticationToken } from './tokens.js';
/** The service that reads authentication settings and providers. */
export { authenticationSettingsServiceToken } from './settings-service.js';

const denyAll: MiddlewareHandler = () => {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'AUTHENTICATION_SETTINGS_FORBIDDEN',
    domain: 'authentication',
    message:
      'Reading the authentication settings requires the authorization plugin.',
  });
};

/** Resolves the settings grant lazily and denies access if no authorization plugin provides one. */
export function requireAuthenticationSettings(
  container: ServiceContainer,
): MiddlewareHandler {
  let access: MiddlewareHandler | undefined;
  return (context, next) => {
    access ??= container.has(authenticationSettingsAccessToken)
      ? container.resolve(authenticationSettingsAccessToken)
      : denyAll;
    return access(context, next);
  };
}
