import { createSignInMethodRegistry } from '../../sign-in-methods.js';
import { describe, expect, it } from 'vitest';

import {
  configuredProviders,
  createOriginResolver,
  missingProviderSettings,
  providersStatus,
} from '../../settings.js';
import {
  describeResetSender,
  settingsEnvironment,
} from '../../settings-service.js';

describe('createOriginResolver', () => {
  const originOf = createOriginResolver({
    layers: {
      defaults: { auth: { plugins: [{ id: 'username' }], session: {} } },
      overrides: {
        app: { publicOrigin: 'https://apps.example.com' },
        auth: { session: { expiresIn: 3600 } },
      },
    },
    environmentVariables: {
      APP_PUBLIC_ORIGIN: 'app.publicOrigin',
      AUTH_EMAIL_PASSWORD: 'auth.email.auth.pass',
      AUTH_SECRET: 'auth.secret',
    },
    environment: {
      APP_PUBLIC_ORIGIN: 'https://apps.example.com',
      AUTH_SECRET: '',
    },
  });

  it('names the environment variable that sets a value, ahead of config.yml', () => {
    expect(originOf('app.publicOrigin')).toEqual({
      path: 'app.publicOrigin',
      source: 'env',
      env: 'APP_PUBLIC_ORIGIN',
    });
  });

  it('tells config.yml, code and defaults apart, ignoring empty variables', () => {
    expect(originOf('auth.session.expiresIn').source).toBe('file');
    expect(originOf('auth.plugins').source).toBe('code');
    expect(originOf('auth.session.updateAge').source).toBe('default');
    expect(originOf('auth.secret').source).toBe('default');
  });

  it('counts a variable as set only when the application’s own environment set it, not the host process', () => {
    const previous = process.env.AUTH_SESSION_EXPIRES_IN;
    process.env.AUTH_SESSION_EXPIRES_IN = '60';
    try {
      const originOfApp = createOriginResolver({
        layers: { defaults: {}, overrides: {} },
        ...settingsEnvironment({
          environmentVariableMappings: () => ({
            APP_PUBLIC_ORIGIN: { path: 'app.publicOrigin', type: 'string' },
            AUTH_SESSION_EXPIRES_IN: {
              path: 'auth.session.expiresIn',
              type: 'number',
            },
          }),
          loadedEnvironmentVariables: () => ['APP_PUBLIC_ORIGIN'],
        }),
      });
      expect(originOfApp('app.publicOrigin')).toEqual({
        path: 'app.publicOrigin',
        source: 'env',
        env: 'APP_PUBLIC_ORIGIN',
      });
      expect(originOfApp('auth.session.expiresIn').source).toBe('default');
    } finally {
      if (previous === undefined) delete process.env.AUTH_SESSION_EXPIRES_IN;
      else process.env.AUTH_SESSION_EXPIRES_IN = previous;
    }
  });
});

describe('describeResetSender', () => {
  it('names the sender in the precedence password reset applies, never its credentials', () => {
    expect(
      describeResetSender({ passwordReset: { mailer: 'system' } }, {}),
    ).toEqual({ kind: 'mailer', mailer: 'system' });
    expect(
      describeResetSender(
        {
          email: {
            provider: 'resend',
            apiKey: 'secret',
            from: 'a@example.com',
          },
        },
        {},
      ),
    ).toEqual({ kind: 'inline', provider: 'resend' });
    expect(describeResetSender({}, { defaultMailer: 'system' })).toEqual({
      kind: 'mailer',
      mailer: 'system',
    });
    // Without a mailer the legacy `system-email` channel sends, when there is one.
    expect(
      describeResetSender(
        { legacyChannels: { 'system-email': { type: 'email' } } },
        {},
      ),
    ).toEqual({ kind: 'legacyChannel' });
    expect(describeResetSender({}, {})).toEqual({ kind: 'none' });
  });
});

describe('missingProviderSettings', () => {
  it('names the client id or secret a social provider leaves empty', () => {
    expect(
      missingProviderSettings(
        { clientId: 'id', clientSecret: 's' },
        'social',
        'github',
      ),
    ).toEqual([]);
    expect(
      missingProviderSettings({ clientId: 'id' }, 'social', 'github'),
    ).toEqual(['clientSecret']);
    expect(
      missingProviderSettings(
        { clientId: ' ', clientSecret: '' },
        'social',
        'google',
      ),
    ).toEqual(['clientId', 'clientSecret']);
    expect(
      missingProviderSettings({ clientId: ['', 'id'] }, 'social', 'google'),
    ).toEqual(['clientSecret']);
    expect(
      missingProviderSettings({ clientSecret: 's' }, 'social', 'tiktok'),
    ).toEqual(['clientKey']);
  });

  it('accepts no client secret where the token endpoint authentication sends none', () => {
    expect(
      missingProviderSettings(
        { clientId: 'id', tokenEndpointAuth: { method: 'none' } },
        'social',
        'vercel',
      ),
    ).toEqual([]);
    expect(
      missingProviderSettings(
        {
          clientId: 'id',
          discoveryUrl:
            'https://sso.example.com/.well-known/openid-configuration',
          tokenEndpointAuth: {
            method: 'private_key_jwt',
            getClientAssertion: async () => 'assertion',
          },
        },
        'oidc',
        'acme',
      ),
    ).toEqual([]);
  });

  it('asks a generic OAuth provider where to sign in', () => {
    expect(
      missingProviderSettings(
        { clientId: 'id', clientSecret: 's' },
        'oidc',
        'acme',
      ),
    ).toEqual(['discoveryUrl']);
    expect(
      missingProviderSettings(
        {
          clientId: 'id',
          clientSecret: 's',
          authorizationUrl: 'https://a.example.com',
        },
        'oidc',
        'acme',
      ),
    ).toEqual(['tokenUrl']);
    expect(
      missingProviderSettings(
        {
          clientId: 'id',
          clientSecret: 's',
          authorizationUrl: 'https://a.example.com',
          tokenUrl: 'https://a.example.com/token',
        },
        'oidc',
        'acme',
      ),
    ).toEqual([]);
  });
});

describe('providersStatus', () => {
  const provider = (missing: string[]) => ({
    id: 'github',
    name: 'GitHub',
    type: 'social' as const,
    missing,
  });

  it('is on while one provider is complete and incomplete while none is', () => {
    expect(providersStatus([])).toBe('notConfigured');
    expect(providersStatus([provider(['clientSecret'])])).toBe('incomplete');
    expect(providersStatus([provider(['clientSecret']), provider([])])).toBe(
      'enabled',
    );
  });
});

it('collects every generic OAuth registration and ignores malformed entries', async () => {
  const plugin = (providerId: string, name: unknown) => ({
    id: 'generic-oauth',
    options: {
      config: [
        null,
        42,
        {
          providerId,
          name,
          clientId: 'id',
          getToken: async () => ({}),
          authorizationUrl: 'https://example.com',
        },
      ],
    },
  });
  const auth = {
    administrationContext: async () => ({
      options: { plugins: [plugin('one', {}), plugin('two', 'Second')] },
      socialProviders: [{ id: 'two' }],
    }),
  };
  expect(await configuredProviders(auth as never)).toEqual([
    { id: 'one', name: 'one', type: 'oidc', missing: [] },
    { id: 'two', name: 'Second', type: 'oidc', missing: [] },
  ]);
});

it('checks the credential required by the selected authentication method', () => {
  expect(
    missingProviderSettings(
      { clientId: 'id', clientAssertion: async () => 'assertion' },
      'social',
      'microsoft',
    ),
  ).toEqual([]);
  expect(
    missingProviderSettings(
      { clientId: 'id', tokenEndpointAuthMethod: 'none' },
      'social',
      'public',
    ),
  ).toEqual([]);
  expect(
    missingProviderSettings(
      { clientId: 'id', tokenEndpointAuth: { method: 'private_key_jwt' } },
      'social',
      'signed',
    ),
  ).toEqual(['tokenEndpointAuth.getClientAssertion']);
});

it('reserves built-in methods and releases each provider hide only once', () => {
  const registry = createSignInMethodRegistry();
  for (const id of [
    'password',
    'device',
    'sso',
    'social',
    'twoFactor',
    'passkey',
  ])
    expect(() => registry.add({ id } as never)).toThrow('already registered');
  const release = registry.hideProvider('internal');
  const second = registry.hideProvider('internal');
  release();
  release();
  expect(registry.hiddenProviders().has('internal')).toBe(true);
  second();
  expect(registry.hiddenProviders().size).toBe(0);
});
