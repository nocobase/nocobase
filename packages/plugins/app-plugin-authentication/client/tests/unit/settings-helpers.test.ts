import { describe, expect, it } from 'vitest';

import {
  canUnlink,
  passwordSignInKnownOn,
} from '../../pages/linked-accounts.js';
import {
  providerEntries,
  signInEntryName,
} from '../../pages/sign-in-entries.js';
import {
  SSO_CONFIG_COMMENTS,
  ssoCallbackUrl,
  ssoConfig,
  toAuthenticatorName,
} from '../../pages/sso-config.js';
import type { AuthenticationSignInMethod } from '../../settings/data.js';

const CONFIG_TYPES = [
  'sso',
  'social',
  'oauth',
  'feishu',
  'dingtalk',
  'wecom',
] as const;

describe('ssoConfig', () => {
  it('writes an authenticator, and nothing authenticators already do', () => {
    for (const type of CONFIG_TYPES)
      for (const signUp of ['create', 'existing'] as const) {
        const config = ssoConfig({ type, id: 'acme', name: 'Acme', signUp });
        expect(config).toContain('  authenticators: {\n');
        expect(config).toContain(`signUp: '${signUp}',`);
        expect(config).toContain(
          "AUTH_ACME_CLIENT_SECRET: envString('authenticators.acme.clientSecret'),",
        );
        expect(config).not.toMatch(
          /genericOAuth|socialProviders|accountLinking|disableImplicitLinking|signInButtons|process\.env/u,
        );
        expect(config).not.toContain('client/');
      }
  });

  it('quotes a name that is no identifier, and a label with a quote', () => {
    const config = ssoConfig({
      type: 'oauth',
      id: 'corp-id',
      name: "Ada's",
      signUp: 'create',
    });
    expect(config).toContain("    'corp-id': {\n");
    expect(config).toContain("label: 'Ada\\'s',");
    expect(config).toContain('AUTH_CORP_ID_CLIENT_ID');
  });

  it('gives a platform’s authenticator type a name of its own', () => {
    for (const type of ['feishu', 'dingtalk', 'wecom'] as const) {
      const config = ssoConfig({
        type,
        id: 'staff',
        name: 'Staff',
        signUp: 'create',
      });
      expect(config).toContain(`    staff: {\n      type: '${type}-oauth',`);
      expect(config).toContain(`        type: '${type}-oauth',`);
      expect(config).toContain('// server/providers/staff-sign-in.ts');
      expect(config).toContain('.resolve(authenticatorTypesToken)');
      expect(config).toContain("publicSignIn: { label: 'Staff' }");
    }
  });
});

describe('the comments of the configuration', () => {
  it('come in the reader’s language while the code stays as it is', () => {
    const comments = Object.fromEntries(
      Object.keys(SSO_CONFIG_COMMENTS).map((key) => [key, `«${key}»`]),
    ) as unknown as typeof SSO_CONFIG_COMMENTS;
    const used = new Set<string>();
    for (const type of CONFIG_TYPES) {
      const config = ssoConfig(
        { type, id: 'acme', name: 'Acme', signUp: 'create' },
        comments,
      );
      expect(config).toContain('// server/config/auth.ts: «merge»');
      for (const [, key] of config.matchAll(/«(\w+)»/gu)) used.add(key);
      for (const text of Object.values(SSO_CONFIG_COMMENTS))
        expect(config).not.toContain(text);
    }
    expect([...used].sort()).toEqual(Object.keys(SSO_CONFIG_COMMENTS).sort());
  });
});

describe('the name and callback of an authenticator', () => {
  it('returns every provider to /callback/<id>', () => {
    expect(
      ssoCallbackUrl('https://apps.example.com/main/api/auth/', 'feishu'),
    ).toBe('https://apps.example.com/main/api/auth/callback/feishu');
  });

  it('holds what somebody types to a name the server accepts', () => {
    expect(toAuthenticatorName('1-Acme ID_2')).toBe('acmeid2');
    expect(toAuthenticatorName('a'.repeat(40))).toHaveLength(32);
  });
});

describe('passwordSignInKnownOn', () => {
  const config = (values: Record<string, unknown>) => ({
    has: (path: string) => path in values,
    get: (path: string) => values[path],
  });

  it('counts a password only when the application publishes that password sign-in is on', () => {
    expect(
      passwordSignInKnownOn(config({ 'auth.emailAndPassword.enabled': true })),
    ).toBe(true);
    expect(
      passwordSignInKnownOn(config({ 'auth.emailAndPassword.enabled': false })),
    ).toBe(false);
    // An application without defineAuthConfig publishes nothing: password sign-in may be off.
    expect(passwordSignInKnownOn(config({}))).toBe(false);
  });

  it('keeps the only provider when the password switch is not published', () => {
    const accounts = [
      { id: 'a1', providerId: 'credential' },
      { id: 'a2', providerId: 'github' },
    ];
    expect(
      canUnlink(accounts[1]!, accounts, {
        password: passwordSignInKnownOn(config({})),
        providers: ['github'],
      }),
    ).toBe(false);
  });
});

describe('canUnlink', () => {
  const password = { id: 'a1', providerId: 'credential' };
  const github = { id: 'a2', providerId: 'github' };
  const feishu = { id: 'a3', providerId: 'feishu' };

  it('keeps the last usable way to sign in when another provider was removed', () => {
    const accounts = [github, feishu];
    const available = { password: true, providers: ['github'] };
    expect(canUnlink(github, accounts, available)).toBe(false);
    expect(canUnlink(feishu, accounts, available)).toBe(true);
  });

  it('does not count a password while password sign-in is off', () => {
    const accounts = [password, github];
    expect(
      canUnlink(github, accounts, { password: false, providers: ['github'] }),
    ).toBe(false);
    expect(
      canUnlink(github, accounts, { password: true, providers: ['github'] }),
    ).toBe(true);
  });
});

describe('providerEntries', () => {
  const methods = [
    { id: 'social', status: 'enabled', providers: ['github'] },
    { id: 'sso', status: 'notConfigured', providers: [] },
  ] as unknown as AuthenticationSignInMethod[];

  it('keeps the button of a provider that lacks a setting, since the sign-in page still shows it', () => {
    const incomplete = [
      { id: 'social', status: 'incomplete', providers: ['github'] },
    ] as unknown as AuthenticationSignInMethod[];
    expect(providerEntries(incomplete, ['github']).shown).toEqual(['github']);
  });

  it('shows a configured provider on the sign-in page only when the application declares its button', () => {
    expect(providerEntries(methods, [])).toEqual({
      shown: [],
      withoutButton: ['github'],
      methods: [],
      notRendered: [],
    });
    expect(providerEntries(methods, ['github'])).toEqual({
      shown: ['github'],
      withoutButton: [],
      methods: [],
      notRendered: [],
    });
  });

  it('leaves it to what the server offers the sign-in page while the application declares no buttons', () => {
    expect(providerEntries(methods, undefined, undefined, [])).toMatchObject({
      shown: [],
      withoutButton: ['github'],
    });
    expect(
      providerEntries(methods, undefined, undefined, ['github']),
    ).toMatchObject({ shown: ['github'], withoutButton: [] });
    // A declared list keeps its meaning, and nothing is called missing before the offer is read.
    expect(providerEntries(methods, [], undefined, ['github']).shown).toEqual(
      [],
    );
    expect(providerEntries(methods).withoutButton).toEqual([]);
  });

  it('counts an enabled method another plugin adds with a sign-in entry, and no built-in method', () => {
    const added = (
      id: string,
      status: string,
      signInEntry: boolean,
    ): AuthenticationSignInMethod =>
      ({
        id,
        status,
        signInEntry,
        providers: [],
      }) as unknown as AuthenticationSignInMethod;
    const platform = added('platform-sso', 'enabled', true);
    expect(
      providerEntries(
        [
          platform,
          added('off', 'notConfigured', true),
          added('api-key', 'enabled', false),
          // Built in, described by the panel itself: the default sign-in page has no passkey button.
          added('passkey', 'enabled', true),
        ],
        [],
      ),
    ).toEqual({
      shown: [],
      withoutButton: [],
      methods: [platform],
      notRendered: [],
    });
  });

  it('shows only the methods the application declares its sign-in page renders, and marks the others', () => {
    const added = (
      id: string,
      status: string,
      signInEntry: boolean,
    ): AuthenticationSignInMethod =>
      ({
        id,
        status,
        signInEntry,
        providers: [],
      }) as unknown as AuthenticationSignInMethod;
    const ldap = added('ldap', 'enabled', true);
    const platform = added('platform-sso', 'enabled', true);
    const custom = added('custom', 'enabled', false);
    const all = [
      ldap,
      platform,
      custom,
      added('off', 'notConfigured', true),
      added('passkey', 'enabled', true),
    ];
    // Declared: a method without its own entry flag counts too, since the application says it renders it.
    expect(providerEntries(all, [], ['ldap', 'custom', 'off'])).toEqual({
      shown: [],
      withoutButton: [],
      methods: [ldap, custom],
      notRendered: [platform],
    });
    // Declared as none: every enabled method with an entry is not shown.
    expect(providerEntries(all, [], [])).toMatchObject({
      methods: [],
      notRendered: [ldap, platform],
    });
  });
});

describe('signInEntryName', () => {
  const entry = {
    label: 'Contoso AD',
    labels: {
      'zh-CN': 'Contoso 域账号',
      'en-GB': 'Contoso directory',
      'pt-BR': ' ',
    },
  };

  it('prefers the locale, then the same language, then the single name, then English', () => {
    expect(signInEntryName(entry, 'zh-CN')).toBe('Contoso 域账号');
    expect(signInEntryName(entry, 'en-US')).toBe('Contoso directory');
    // Not across Chinese scripts, and a blank name counts as absent.
    expect(signInEntryName(entry, 'zh-TW')).toBe('Contoso AD');
    expect(signInEntryName(entry, 'pt-BR')).toBe('Contoso AD');
    expect(
      signInEntryName({ labels: { 'en-US': 'Contoso AD' } }, 'ja-JP'),
    ).toBe('Contoso AD');
  });

  it('leaves the method’s title to the caller when no name is configured', () => {
    expect(signInEntryName(undefined, 'en-US')).toBeUndefined();
    expect(signInEntryName({ label: '  ' }, 'en-US')).toBeUndefined();
  });
});
