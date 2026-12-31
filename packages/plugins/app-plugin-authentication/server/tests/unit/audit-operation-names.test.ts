import { I18nRuntime } from '@nocobase/i18n';
import { expect, it } from 'vitest';
import clientLocales from '../../../client/locales/index.js';
import serverLocales from '../../../locales/index.js';
import { authAuditOptions } from '../../audit.js';

const namespace = '@nocobase/app-plugin-authentication';
const historicalKey = 'audit.operations.signIn';

it.each([
  { side: 'server', loaders: serverLocales },
  { side: 'client', loaders: clientLocales },
])(
  'resolves historical and new sign-in names on the $side',
  async ({ loaders }) => {
    const email = authAuditOptions('/sign-in/email');
    const username = authAuditOptions('/sign-in/username');
    if (!email || !username)
      throw new Error('Expected both sign-in declarations');
    expect(email).toMatchObject({
      action: 'auth:signIn',
      operationName: {
        ns: namespace,
        key: 'audit.operations.signInWithEmail',
        defaultValue: 'Sign in with email',
      },
    });
    expect(username).toMatchObject({
      action: 'auth:signIn',
      operationName: {
        ns: namespace,
        key: 'audit.operations.signInWithUsername',
        defaultValue: 'Sign in with a username',
      },
    });

    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      locales: ['en-US', 'zh-CN'],
    });
    runtime.registerNamespace(namespace, loaders);
    await runtime.init('en-US');

    const names = () => {
      const translate = runtime.getFixedT(namespace);
      return [
        translate(historicalKey),
        translate('audit.operations.signInWithEmail'),
        translate('audit.operations.signInWithUsername'),
      ];
    };
    expect(names()).toEqual([
      'Sign in',
      'Sign in with email',
      'Sign in with a username',
    ]);
    await runtime.changeLanguage('zh-CN');
    expect(names()).toEqual(['登录', '使用邮箱登录', '使用用户名登录']);
  },
);

it('records an LDAP sign-in as a sign-in attempt', () => {
  expect(authAuditOptions('/sign-in/ldap')).toMatchObject({
    action: 'auth:signIn',
    authenticationAttempt: true,
    operationName: { ns: namespace, key: historicalKey },
  });
});

it.each(['/sign-in/email/', '//sign-in//email', '/sign-in/email///'])(
  'records %s like the canonical path Better Auth serves',
  (path) => {
    expect(authAuditOptions(path)).toMatchObject({
      action: 'auth:signIn',
      authenticationAttempt: true,
      operationName: { key: 'audit.operations.signInWithEmail' },
    });
  },
);

it.each([
  ['/request-password-reset', 'auth:requestPasswordReset'],
  ['/change-email', 'auth:changeEmail'],
  ['/delete-user', 'auth:deleteAccount'],
  ['/revoke-session', 'auth:revokeSessions'],
  ['/revoke-sessions', 'auth:revokeSessions'],
  ['/revoke-other-sessions', 'auth:revokeSessions'],
  ['/link-social', 'auth:linkAccount'],
  ['/unlink-account', 'auth:unlinkAccount'],
  ['/sign-in/social', 'auth:signIn'],
  ['/sign-in/magic-link', 'auth:signIn'],
  ['/device/approve', 'auth:deviceAuthorization'],
  ['/two-factor/enable', 'auth:twoFactor'],
  ['/passkey/delete-passkey', 'auth:passkey'],
])('records the security-sensitive operation %s', (path, action) => {
  expect(authAuditOptions(path)).toMatchObject({ action });
});

it('records an OAuth provider callback, the only read that signs someone in', () => {
  expect(authAuditOptions('/callback/github', 'GET')).toMatchObject({
    action: 'auth:signIn',
    authenticationAttempt: true,
    operationName: { key: 'audit.operations.signInWithProvider' },
  });
  expect(authAuditOptions('/get-session', 'GET')).toBe(false);
  expect(authAuditOptions('/sign-in/email', 'GET')).toBe(false);
});

it('records a wrong code at the second step of a sign-in, when nobody is signed in yet', () => {
  for (const path of [
    '/two-factor/verify-totp',
    '/two-factor/verify-backup-code',
  ])
    expect(authAuditOptions(path)).toMatchObject({
      action: 'auth:twoFactor',
      authenticationAttempt: true,
    });
});

it('names the API key an operation created or deleted without reading its body', () => {
  for (const path of ['/api-key/create', '/api-key/delete/']) {
    const options = authAuditOptions(path);
    if (!options?.resolveTargets) throw new Error('Expected targets');
    expect(options.captureBody).toBe(false);
    const context = {
      get: (name: string) =>
        name === 'authHttpIdentity'
          ? { userId: 'user-1', apiKeyId: 'key-1' }
          : undefined,
    };
    expect(
      options.resolveTargets(
        {
          status: 200,
          request: undefined,
          response: undefined,
          value: undefined,
        },
        context as never,
      ),
    ).toEqual({ collection: 'apikey', key: 'key-1' });
  }
});
