import type { AuditRouteOptions } from '@nocobase/audit';
import type { Context } from 'hono';
import auditLabels from '../locales/en-US.js';
import type { AuthEnv } from './auth.js';

const labels = auditLabels.audit.operations;
type Operation = keyof typeof labels;
type Descriptor = readonly [
  action: Operation,
  authenticationAttempt?: boolean,
  label?: Operation,
];
const operations: ReadonlyMap<string, Descriptor> = new Map([
  ['/sign-in/email', ['signIn', true, 'signInWithEmail']],
  ['/sign-in/username', ['signIn', true, 'signInWithUsername']],
  // `@nocobase/app-plugin-auth-ldap`'s endpoint, recorded like every other sign-in attempt.
  ['/sign-in/ldap', ['signIn', true]],
  ['/sign-in/social', ['signIn', true, 'signInWithProvider']],
  ['/sign-up/email', ['signUp', true]],
  ['/sign-out', ['signOut']],
  ['/change-password', ['changePassword']],
  ['/set-password', ['changePassword']],
  ['/request-password-reset', ['requestPasswordReset']],
  ['/reset-password', ['resetPassword', true]],
  ['/update-user', ['updateProfile']],
  ['/change-email', ['changeEmail']],
  ['/delete-user', ['deleteAccount']],
  ['/revoke-session', ['revokeSessions']],
  ['/revoke-sessions', ['revokeSessions']],
  ['/revoke-other-sessions', ['revokeSessions']],
  ['/link-social', ['linkAccount']],
  ['/unlink-account', ['unlinkAccount']],
  // The second step of a sign-in: a wrong code is recorded although nobody is signed in yet.
  ['/two-factor/verify-totp', ['twoFactor', true]],
  ['/two-factor/verify-backup-code', ['twoFactor', true]],
  // `@nocobase/app-plugin-auth-passkey`: signing in with a passkey, unlike the other `/passkey/` endpoints.
  ['/passkey/verify-authentication', ['signIn', true]],
]);
/** Endpoint families a Better Auth plugin adds, matched by prefix after the exact paths above. */
const families: readonly (readonly [prefix: string, Descriptor])[] = [
  ['/sign-in/', ['signIn', true]],
  ['/callback/', ['signIn', true, 'signInWithProvider']],
  ['/oauth2/callback/', ['signIn', true, 'signInWithProvider']],
  ['/device/', ['deviceAuthorization']],
  ['/two-factor/', ['twoFactor']],
  ['/passkey/', ['passkey']],
];

/**
 * The one spelling of an `/api/auth/*` path that both the audit and Better Auth see: no repeated slashes and no
 * trailing slash. `/sign-in/email/` must not escape an audit record that `/sign-in/email` gets.
 */
export function canonicalAuthPath(path: string): string {
  const collapsed = path.replace(/\/{2,}/gu, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/u, '') || '/' : '/';
}

function operationName(
  operation: Operation,
): NonNullable<AuditRouteOptions['operationName']> {
  return {
    ns: '@nocobase/app-plugin-authentication',
    key: `audit.operations.${operation}`,
    defaultValue: labels[operation],
  };
}

function descriptorOf(path: string): Descriptor | undefined {
  return (
    operations.get(path) ??
    families.find(([prefix]) => path.startsWith(prefix))?.[1]
  );
}

/** A connection test of an authenticator: who ran it and for which one, never the settings tested or the result. */
export const AUTHENTICATOR_TEST_AUDIT: AuditRouteOptions = {
  action: 'authentication:testAuthenticator',
  resource: 'authenticator',
  operationName: operationName('testAuthenticator'),
  captureBody: false,
  target: (context) => ({
    collection: 'authenticator',
    key: context.req.param('name'),
  }),
};

/**
 * How the audit records a Better Auth request, by its path below `/api/auth`. Writes are recorded; of reads, only an
 * OAuth provider's callback, which signs a person in.
 */
export function authAuditOptions(
  path: string,
  method = 'POST',
): AuditRouteOptions | false {
  const canonical = canonicalAuthPath(path);
  if (method !== 'POST') {
    if (
      method !== 'GET' ||
      !(
        canonical.startsWith('/callback/') ||
        canonical.startsWith('/oauth2/callback/')
      )
    )
      return false;
  }
  if (canonical === '/api-key/create' || canonical === '/api-key/delete') {
    const create = canonical === '/api-key/create';
    return {
      action: create ? 'auth:createApiKey' : 'auth:revokeApiKey',
      operationName: operationName(create ? 'createApiKey' : 'revokeApiKey'),
      resource: 'apikey',
      // The created key is in the response: never buffer it. Its ID comes from the endpoint itself.
      captureBody: false,
      target: () => ({ collection: 'apikey' }),
      resolveTargets: (_result, context) => ({
        collection: 'apikey',
        key: (context as Context<AuthEnv>).get('authHttpIdentity')?.apiKeyId,
      }),
    };
  }
  const operation = descriptorOf(canonical);
  if (!operation) return false;
  const [name, authenticationAttempt, label = name] = operation;
  return {
    action: `auth:${name}`,
    operationName: operationName(label),
    resource: 'user',
    captureBody: false,
    authenticationAttempt,
    target: () => ({ collection: 'user' }),
    resolveTargets: (_result, context) => ({
      collection: 'user',
      key: (context as Context<AuthEnv>).get('authHttpIdentity')?.userId,
    }),
  };
}
