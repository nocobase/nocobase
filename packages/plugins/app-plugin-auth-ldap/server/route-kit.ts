/**
 * What the plugin's route files are built from: the guards, the connection-test limit and audit declaration, the error
 * handler and the request and response schemas. A route file imports only from here and other packages' public
 * entries, so a copy an application ejects keeps following the plugin's upgrades.
 *
 * @module
 */
import type { AuditRouteOptions } from '@nocobase/audit';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  settingsGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { ApiError } from '@nocobase/app-server/router';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { ErrorHandler, MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';

import { ConnectionTestLimitError } from './service.js';
import {
  LDAP_DIRECTORY_SETTINGS,
  LDAP_TEST_CONNECTION_ACTION,
} from './settings.js';
import { authLdapServiceToken } from './tokens.js';

export * from './route-support/schemas.js';
/** The LDAP service the routes read the settings and run the connection test through. */
export { authLdapServiceToken } from './tokens.js';
/** The connection-test permission: the settings item and its action. */
export {
  LDAP_DIRECTORY_SETTINGS,
  LDAP_TEST_CONNECTION_ACTION,
} from './settings.js';
/** The Authentication settings `read` check, which reading the LDAP settings shares with the Authentication page. */
export {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  requireAuthenticationSettings,
} from '@nocobase/app-plugin-authentication/server/route-kit';

/** The API document tag of the plugin's routes. */
export const AUTH_LDAP_TAGS: string[] = ['AuthLdap'];

/** Renders authorization refusals and the plugin's errors with the standard API response. */
export const handleAuthLdapRouteError: ErrorHandler = settingsRouteError();

const denyWithoutAuthorization: MiddlewareHandler = () => {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'AUTH_LDAP_CONNECTION_TEST_FORBIDDEN',
    domain: 'authLdap',
    message: 'Testing the LDAP connection requires the authorization plugin.',
  });
};

/**
 * Requires the `authLdap.directory` `testConnection` permission, a separate grant from reading the settings: the test
 * binds the service account and searches the directory. Denies everybody without the authorization plugin.
 */
export function requireConnectionTest(
  container: ServiceContainer,
): MiddlewareHandler {
  let check: MiddlewareHandler | undefined;
  return (context, next) => {
    check ??= container.has(authorizationToken)
      ? every(
          container.resolve(authorizationToken).middleware(),
          settingsGuard(LDAP_DIRECTORY_SETTINGS, LDAP_TEST_CONNECTION_ACTION),
        )
      : denyWithoutAuthorization;
    return check(context, next);
  };
}

/** Refuses a person's connection tests beyond the per-minute limit with `429`. */
export function limitConnectionTests(
  container: ServiceContainer,
): MiddlewareHandler {
  return async (context, next) => {
    const actor: unknown = Reflect.get(context.get('auth') ?? {}, 'user');
    const id =
      typeof actor === 'object' && actor !== null
        ? String(Reflect.get(actor, 'id'))
        : 'anonymous';
    try {
      await container.resolve(authLdapServiceToken).admitConnectionTest(id);
    } catch (error) {
      if (!(error instanceof ConnectionTestLimitError)) throw error;
      context.header('Retry-After', String(error.retryAfter));
      throw new ApiError({
        status: 'RESOURCE_EXHAUSTED',
        reason: 'AUTH_LDAP_CONNECTION_TEST_LIMITED',
        domain: 'authLdap',
        message: 'Too many connection tests. Try again in a minute.',
      });
    }
    await next();
  };
}

/**
 * How a connection test is recorded in the audit log: who ran it and whether it was allowed, never the request body
 * (the user name looked up) nor the result (entries, DNs, groups).
 */
export const CONNECTION_TEST_AUDIT: AuditRouteOptions = {
  action: 'authLdap:testConnection',
  resource: 'authLdap',
  operationName: {
    ns: '@nocobase/app-plugin-auth-ldap',
    key: 'audit.operations.testConnection',
    defaultValue: 'Test the LDAP connection',
  },
  captureBody: false,
};
