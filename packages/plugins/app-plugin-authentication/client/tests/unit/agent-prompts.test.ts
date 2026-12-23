import { describe, expect, it } from 'vitest';

import locales from '../../locales/index.js';
import enUS from '../../locales/en-US.js';
import zhCN from '../../locales/zh-CN.js';
import {
  guideContext,
  methodPrompt,
  providerPrompt,
  type ProviderPromptInput,
  type Translate,
} from '../../pages/agent-prompts.js';

/** The plugin's `t` over one locale's resources; a missing key fails the test instead of showing the key. */
function translator(resources: object): Translate {
  return (key, values = {}) => {
    const text = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        resources,
      );
    if (typeof text !== 'string') throw new Error(`Missing translation ${key}`);
    return text.replace(/\{\{(\w+)\}\}/gu, (_match, name: string) =>
      String(values[name]),
    );
  };
}

const t = translator(enUS);
const feishu: ProviderPromptInput = {
  type: 'feishu',
  id: 'feishu',
  name: 'Feishu',
  signUp: 'create',
  callbackUrl: 'https://crm.example.com/api/auth/callback/feishu',
  appName: 'Acme CRM',
  origin: 'https://crm.example.com',
};

describe('the prompts the guides hand to a development agent', () => {
  it('connect a social provider with type: social', () => {
    const github = providerPrompt(t, {
      ...feishu,
      type: 'social',
      id: 'github',
      name: 'GitHub',
      callbackUrl: 'https://crm.example.com/api/auth/callback/github',
    });
    expect(github).toContain('sign-in with GitHub');
    expect(github).toContain('add github with type: social');
    expect(github).toContain("type: 'social',\n      provider: 'github',");
    expect(github).toContain(
      'AUTH_GITHUB_CLIENT_ID and AUTH_GITHUB_CLIENT_SECRET',
    );
    expect(github).toContain(
      'The callback URL is https://crm.example.com/api/auth/callback/github.',
    );
    expect(github).not.toContain('authenticatorTypesToken');
  });

  it('connect a standard identity provider with type: oidc', () => {
    const discoveryUrl =
      'https://<okta-domain>/.well-known/openid-configuration';
    const okta = providerPrompt(t, {
      ...feishu,
      type: 'sso',
      id: 'okta',
      name: 'Okta',
      discoveryUrl,
      callbackUrl: 'https://crm.example.com/api/auth/callback/okta',
    });
    expect(okta).toContain('single sign-on with Okta');
    expect(okta).toContain('add okta with type: oidc');
    expect(okta).toContain(
      `type: 'oidc',\n      label: 'Okta',\n      discoveryUrl: '${discoveryUrl}',`,
    );
    expect(okta).toContain('AUTH_OKTA_CLIENT_ID and AUTH_OKTA_CLIENT_SECRET');
    expect(okta).toContain('/api/auth/callback/okta.');
    expect(okta).not.toContain('authenticatorTypesToken');
  });

  it.each([
    ['feishu', 'Feishu', 'union_id'],
    ['dingtalk', 'DingTalk', 'unionId'],
    ['wecom', 'WeCom', 'userid'],
  ] as const)(
    'register an authenticator type for %s, which type: oidc cannot connect',
    (id, name, account) => {
      const prompt = providerPrompt(t, {
        ...feishu,
        type: id,
        id,
        name,
        callbackUrl: `https://crm.example.com/api/auth/callback/${id}`,
      });
      expect(prompt).toContain(`single sign-on with ${name}`);
      expect(prompt).toContain('“Provide a type from the application”');
      expect(prompt).toContain(
        `register the type ${id}-oauth through authenticatorTypesToken in server/providers/${id}-sign-in.ts`,
      );
      expect(prompt).toContain(`accounts are identified by ${account}`);
      expect(prompt).toContain(`    ${id}: {\n      type: '${id}-oauth',`);
      expect(prompt).toContain(`/api/auth/callback/${id}.`);
      expect(prompt).toContain(
        'Make sure app.publicOrigin is https://crm.example.com.',
      );
      expect(prompt).not.toContain("type: 'oidc'");
    },
  );

  it('follow the chosen first sign-in', () => {
    const create = providerPrompt(t, feishu);
    const existing = providerPrompt(t, { ...feishu, signUp: 'existing' });
    expect(create).toContain('create an account automatically');
    expect(create).toContain("signUp: 'create',");
    expect(create).not.toContain('signUp: existing');
    expect(existing).toContain('existing accounts only');
    expect(existing).toContain("signUp: 'existing',");
    expect(existing).not.toContain('signUp: create');
    for (const prompt of [create, existing]) {
      expect(prompt).toContain('never write them into code');
      expect(prompt).toContain('lint, typecheck, test and build');
      expect(prompt).toContain(
        'which environment variables the deployment must set',
      );
    }
  });

  it('ask in no language for what authenticators do by themselves', async () => {
    expect(Object.keys(locales)).toHaveLength(12);
    for (const [locale, load] of Object.entries(locales)) {
      const { default: resource } = await load();
      for (const type of [
        'sso',
        'social',
        'oauth',
        'feishu',
        'dingtalk',
        'wecom',
      ] as const)
        for (const signUp of ['create', 'existing'] as const) {
          const prompt = providerPrompt(translator(resource), {
            ...feishu,
            type,
            signUp,
          });
          expect({ locale, type, prompt }).toEqual({
            locale,
            type,
            prompt: expect.stringContaining('auth.authenticators') as string,
          });
          expect(prompt).toContain(`signUp: ${signUp}`);
          expect(prompt).toContain(feishu.callbackUrl);
          expect(prompt).toContain('AUTH_FEISHU_CLIENT_SECRET');
          expect(prompt).not.toMatch(
            /signInButtons|disableImplicitLinking|disableSignUp:? ?(?:true|false)|genericOAuth|socialProviders|undefined|\{\{/u,
          );
        }
    }
  });

  it('ask for two-factor authentication with the exports Better Auth ships and the sections the plugin lacks', () => {
    const prompt = methodPrompt(t, {
      method: 'twoFactor',
      appName: 'Acme CRM',
      origin: 'https://crm.example.com',
    });
    expect(prompt).toContain(
      "twoFactor({ issuer: 'Acme CRM' }) from better-auth/plugins",
    );
    expect(prompt).toContain(
      'twoFactorClient() from better-auth/client/plugins',
    );
    expect(prompt).toContain('database/main/migrations/');
    expect(prompt).toContain('Do not run better-auth’s own migrate');
    expect(prompt).toContain(
      'Confirm Account and security shows the Two-factor authentication section',
    );
    expect(prompt).toContain('twoFactorRedirect');
  });

  it('ask for passkeys from their own package, bound to app.publicOrigin, with the field mapping the columns need', () => {
    const prompt = methodPrompt(t, {
      method: 'passkey',
      appName: "Ada's app",
      origin: 'https://crm.example.com',
    });
    expect(prompt).toContain('Install @better-auth/passkey');
    expect(prompt).toContain('add passkey from @better-auth/passkey');
    expect(prompt).toContain('passkeyClient from @better-auth/passkey/client');
    expect(prompt).toContain("rpName 'Ada\\'s app'");
    // A line break in the name stays inside the literal.
    expect(
      methodPrompt(t, {
        method: 'passkey',
        appName: 'Ada\r\nOps',
        origin: 'https://crm.example.com',
      }),
    ).toContain("rpName 'Ada\\r\\nOps'");
    expect(prompt).toContain('from app.publicOrigin instead of hard-coding');
    expect(prompt).toContain('the public address is https://crm.example.com');
    expect(prompt).toContain(
      "schema: { passkey: { fields: { credentialID: 'credentialId' } } }",
    );
    expect(prompt).toContain('Passkeys section');
    expect(prompt).toContain('signIn.passkey');
  });

  it('connect a provider type: social does not cover with type: oidc, by discovery or by its endpoints', () => {
    const other = providerPrompt(t, {
      ...feishu,
      type: 'oauth',
      id: 'custom',
      name: 'custom',
      callbackUrl: 'https://crm.example.com/api/auth/callback/custom',
    });
    expect(other).toContain('type: social does not cover custom');
    expect(other).toContain('If custom publishes OIDC discovery');
    expect(other).toContain('return the account id as sub or id');
    expect(other).toContain('“Provide a type from the application”');
    for (const field of [
      "type: 'oidc',",
      'discoveryUrl:',
      'authorizationUrl:',
      'tokenUrl:',
      'userInfoUrl:',
    ])
      expect(other).toContain(field);
    expect(other).toContain(
      'AUTH_CUSTOM_CLIENT_ID and AUTH_CUSTOM_CLIENT_SECRET',
    );
    expect(other).toContain('/api/auth/callback/custom');
  });

  it('name the application and the address it is reached at, in all four prompts', () => {
    const lines = [
      providerPrompt(t, { ...feishu, appName: 'Northwind Ops' }),
      providerPrompt(t, {
        ...feishu,
        type: 'social',
        id: 'github',
        name: 'GitHub',
        appName: 'Northwind Ops',
      }),
      methodPrompt(t, {
        method: 'twoFactor',
        appName: 'Northwind Ops',
        origin: 'https://crm.example.com',
      }),
      methodPrompt(t, {
        method: 'passkey',
        appName: 'Northwind Ops',
        origin: 'https://crm.example.com',
      }),
    ];
    for (const prompt of lines)
      expect(prompt).toContain(
        'The application is Northwind Ops, reached at https://crm.example.com.',
      );
  });

  it('take the configured name and app.publicOrigin, or the browser’s when they are not set', () => {
    expect(
      guideContext({
        configuredTitle: 'Northwind Ops',
        documentTitle: 'Something else',
        publicOrigin: 'https://crm.example.com',
        browserOrigin: 'http://127.0.0.1:13000',
      }),
    ).toEqual({
      appName: 'Northwind Ops',
      origin: 'https://crm.example.com',
      originConfigured: true,
    });
    expect(
      guideContext({
        configuredTitle: undefined,
        documentTitle: 'Acme',
        publicOrigin: null,
        browserOrigin: 'http://127.0.0.1:13000',
      }),
    ).toEqual({
      appName: 'Acme',
      origin: 'http://127.0.0.1:13000',
      originConfigured: false,
    });
    const browsing = guideContext({
      configuredTitle: ' ',
      documentTitle: '',
      publicOrigin: null,
      browserOrigin: 'http://127.0.0.1:13000',
    });
    expect(browsing.appName).toBe('NocoBase');
    expect(methodPrompt(t, { method: 'passkey', ...browsing })).toContain(
      'the public address is http://127.0.0.1:13000',
    );
  });

  it('have every line in Chinese too', () => {
    const zh = translator(zhCN);
    for (const type of ['sso', 'social', 'oauth', 'wecom'] as const)
      expect(providerPrompt(zh, { ...feishu, type })).toContain(
        '请在这个 NocoBase 应用里开启',
      );
    for (const method of ['twoFactor', 'passkey'] as const)
      expect(
        methodPrompt(zh, {
          method,
          appName: 'Acme',
          origin: 'https://a.example',
        }),
      ).toContain('完成后告诉我改了哪些文件');
  });
});
