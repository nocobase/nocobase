// @vitest-environment node
import {
  AppConfig,
  defaultAppConfigs,
  defineConfigVariant,
} from '@nocobase/app-server/config';
import type { ConfigChange, ConfigStoreSnapshot } from '@nocobase/config';
import type { BetterAuthOptions } from 'better-auth';
import { bearer, genericOAuth, twoFactor, username } from 'better-auth/plugins';
import { describe, expect, it, vi } from 'vitest';

import {
  builtinAuthenticatorVariants,
  registerBuiltinAuthenticators,
} from '../../authenticators/builtin.js';
import { compileAuthenticators } from '../../authenticators/compile.js';
import { defineAuthenticatorVariant } from '../../authenticators/conflicts.js';
import {
  genericOAuthConfigs,
  mergeAuthenticators,
} from '../../authenticators/merge.js';
import { createRebuildQueue } from '../../authenticators/rebuild-queue.js';
import { createAuthenticatorTypeRegistry } from '../../authenticators/registry.js';
import type { AuthenticatorTypeRegistry } from '../../authenticators/types.js';
import { managedLinkingPlugin } from '../../managed-linking.js';
import { defineAuthConfig } from '../../config.js';

const SECRET = 'the-client-secret';
const github = {
  type: 'social',
  provider: 'github',
  clientId: 'github-id',
  clientSecret: SECRET,
};
const okta = {
  type: 'oidc',
  discoveryUrl: 'https://okta.example.com/.well-known/openid-configuration',
  clientId: 'okta-id',
  clientSecret: SECRET,
};

function registry(changed?: () => void): AuthenticatorTypeRegistry {
  const types = createAuthenticatorTypeRegistry(changed);
  registerBuiltinAuthenticators(types);
  return types;
}

function compile(
  authenticators: Record<string, unknown>,
  explicit: Pick<BetterAuthOptions, 'plugins' | 'socialProviders'> = {},
  types = registry(),
) {
  const snapshot = compileAuthenticators({
    authenticators,
    types,
    explicit,
    context: {
      app: { name: 'main', publicOrigin: undefined, publicBasePath: '/main' },
    },
  });
  return { snapshot, merged: mergeAuthenticators(explicit, snapshot) };
}

const status = ({ snapshot }: ReturnType<typeof compile>) =>
  Object.fromEntries(
    [...snapshot.entries.values()].map((entry) => [entry.name, entry.status]),
  );

describe('authenticator types', () => {
  it('refuses a type registered twice and registers it again once removed', () => {
    const changed = vi.fn();
    const types = createAuthenticatorTypeRegistry(changed);
    const definition = { type: 'example', build: () => ({}) };
    const remove = types.register(definition);
    expect(() => types.register(definition)).toThrow('already registered');
    expect(types.get('example')).toBe(definition);
    remove();
    remove();
    expect(types.list()).toEqual([]);
    expect(changed).toHaveBeenCalledTimes(2);
    types.register(definition);
    expect(types.list()).toEqual([definition]);
  });
});

describe('compiled authenticators', () => {
  it('turns entries into plugins, OAuth providers and social providers', () => {
    const { snapshot, merged } = compile({
      username: { type: 'username' },
      device: { type: 'device-authorization', clientIds: ['my-cli'] },
      bearer: { type: 'bearer', enabled: true },
      github: { ...github, signUp: 'existing' },
      okta,
    });
    expect([...snapshot.entries.values()].map(({ status }) => status)).toEqual(
      Array(5).fill('active'),
    );
    expect(merged.plugins?.map(({ id }) => id)).toEqual([
      'username',
      'device-authorization',
      'bearer',
      'generic-oauth',
    ]);
    expect(genericOAuthConfigs(merged.plugins!.at(-1)!)).toEqual([
      expect.objectContaining({
        providerId: 'okta',
        discoveryUrl: okta.discoveryUrl,
        scopes: ['openid', 'profile', 'email'],
        pkce: true,
        disableSignUp: false,
      }),
    ]);
    expect(merged.socialProviders).toEqual({
      github: {
        clientId: 'github-id',
        clientSecret: SECRET,
        disableSignUp: true,
      },
    });
    expect([...snapshot.managedProviderIds]).toEqual(['github', 'okta']);
    expect(snapshot.publicSignIn).toEqual([
      {
        name: 'github',
        type: 'social',
        mode: 'button',
        provider: 'github',
        label: 'GitHub',
      },
      {
        name: 'okta',
        type: 'oidc',
        mode: 'button',
        provider: 'okta',
        label: 'Okta',
      },
    ]);
    const validateClient = merged.plugins!.find(
      ({ id }) => id === 'device-authorization',
    )!.options?.validateClient as (id: string) => boolean;
    expect(validateClient('my-cli')).toBe(true);
    expect(validateClient('nocobase-cli')).toBe(false);
  });

  it.each([
    [undefined, 'GitHub'],
    ['  ', 'GitHub'],
    [' Staff sign-in ', 'Staff sign-in'],
  ])(
    'calls a social provider labeled %j %s on the sign-in page',
    (label, shown) => {
      const { snapshot, merged } = compile({
        staff: { ...github, ...(label === undefined ? {} : { label }) },
      });
      expect(snapshot.publicSignIn).toMatchObject([
        { name: 'staff', provider: 'github', label: shown },
      ]);
      expect(merged.socialProviders?.github).not.toHaveProperty('label');
    },
  );

  it('turns on only what is declared and not disabled', () => {
    expect(compile({}).merged).toEqual({});
    const disabled = compile({ github: { ...github, enabled: false } });
    expect(status(disabled)).toEqual({ github: 'disabled' });
    expect(disabled.merged).toEqual({});
  });

  it('leaves out only the entry that cannot be used', () => {
    const types = registry();
    types.register({
      type: 'throws',
      build: (entry) => {
        throw new Error(
          `Refused ${String(entry.appSecret)} at https://user:hunter2@idp.example.com`,
        );
      },
    });
    const result = compile(
      {
        username: { type: 'username' },
        missing: { type: 'not-installed' },
        incomplete: { ...github, clientSecret: ' ' },
        endpoints: { ...okta, discoveryUrl: undefined },
        'Bad.Name': { type: 'bearer' },
        credential: okta,
        switch: { type: 'bearer', enabled: 'false' },
        broken: { type: 'throws', appSecret: SECRET },
        policy: { ...okta, signUp: 'exisiting' },
        empty: null,
        okta,
      },
      {},
      types,
    );
    const { username, okta: working, ...rest } = status(result);
    expect([username, working]).toEqual(['active', 'active']);
    expect(new Set(Object.values(rest))).toEqual(new Set(['error']));
    const diagnostic = (name: string) =>
      result.snapshot.entries.get(name)?.diagnostic;
    expect(diagnostic('missing')).toContain('"not-installed"');
    expect(diagnostic('incomplete')).toBe('clientSecret must be set.');
    expect(diagnostic('endpoints')).toBe(
      'Set discoveryUrl, or both authorizationUrl and tokenUrl.',
    );
    expect(diagnostic('broken')).toBe(
      'Refused [redacted] at https://[redacted]@idp.example.com',
    );
    expect(result.merged.plugins?.map(({ id }) => id)).toEqual([
      'username',
      'generic-oauth',
    ]);
  });

  it('leaves out an entry with a setting of the wrong type instead of misreading it', () => {
    const endpoints = {
      authorizationUrl: 'https://idp.example.com/authorize',
      tokenUrl: 'https://idp.example.com/token',
    };
    const cases: [string, Record<string, unknown>][] = [
      ['displayUsername', { type: 'username', displayUsername: 'false' }],
      ['clientIds', { type: 'device-authorization', clientIds: 'my-cli' }],
      ['clientIds', { type: 'device-authorization', clientIds: ['cli', 1] }],
      ['expiresIn', { type: 'device-authorization', expiresIn: 600 }],
      ['tenantId', { ...github, provider: 'microsoft', tenantId: 7 }],
      ['scopes', { ...okta, scopes: 'openid' }],
      ['scopes', { ...okta, scopes: ['openid', ''] }],
      ['pkce', { ...okta, pkce: 'false' }],
      ['discoveryUrl', { ...okta, discoveryUrl: ['https://idp.example.com'] }],
      ['discoveryUrl', { ...okta, discoveryUrl: 'file:///etc/passwd' }],
      ['discoveryUrl', { ...okta, discoveryUrl: 'idp.example.com' }],
      [
        'authorizationUrl',
        { ...okta, ...endpoints, authorizationUrl: 'javascript:alert(1)' },
      ],
      ['tokenUrl', { ...okta, ...endpoints, tokenUrl: 'data:,token' }],
      ['userInfoUrl', { ...okta, userInfoUrl: 'ftp://idp.example.com/me' }],
    ];
    // Better Auth reports its own settings as a list of issues, which is told as a sentence.
    expect(
      compile({
        device: { type: 'device-authorization', expiresIn: 'soon' },
      }).snapshot.entries.get('device')?.diagnostic,
    ).toMatch(/^expiresIn: Invalid time string format\./u);
    for (const [field, entry] of cases) {
      const { snapshot, merged } = compile({
        broken: entry,
        bearer: { type: 'bearer' },
      });
      expect(snapshot.entries.get('broken')).toMatchObject({
        status: 'error',
        diagnostic: expect.stringMatching(new RegExp(`^${field} must be `)),
      });
      expect(merged.plugins?.map(({ id }) => id)).toEqual(['bearer']);
    }
    expect(
      status(
        compile({
          local: { ...okta, discoveryUrl: 'http://127.0.0.1:8080/x' },
        }),
      ),
    ).toEqual({ local: 'active' });
  });

  it('keeps the first of two conflicting entries', () => {
    const result = compile({
      bearer: { type: 'bearer' },
      again: { type: 'bearer' },
      github,
      other: github,
      google: { ...github, provider: 'google' },
      // Its provider id is the one the GitHub sign-in uses.
      okta,
    });
    expect(status(result)).toEqual({
      bearer: 'active',
      again: 'error',
      github: 'active',
      other: 'error',
      google: 'active',
      okta: 'active',
    });
    expect(result.snapshot.entries.get('again')?.diagnostic).toContain(
      'Only one "bearer" authenticator',
    );
    expect(status(compile({ gh: github, github: okta }))).toEqual({
      gh: 'active',
      github: 'error',
    });
  });

  it('gives a refused entry no part in later conflicts', () => {
    expect(
      status(
        compile({
          first: { ...github, clientId: '' },
          second: github,
        }),
      ),
    ).toEqual({ first: 'error', second: 'active' });
  });

  it('keeps what the application code configures over an authenticator of the same id', () => {
    const plugin = username({ minUsernameLength: 5 });
    const plugins = [
      plugin,
      genericOAuth({ config: [{ ...okta, providerId: 'legacy' }] }),
      bearer(),
      genericOAuth({ config: [{ ...okta, providerId: 'platform' }] }),
    ];
    const socialProviders = { github: { clientId: 'code', clientSecret: 'x' } };
    const { snapshot, merged } = compile(
      {
        username: { type: 'username' },
        github,
        google: { ...github, provider: 'google' },
        legacy: { ...okta, clientId: 'other' },
        okta,
      },
      { plugins, socialProviders },
    );
    expect(merged.plugins?.map(({ id }) => id)).toEqual([
      'username',
      'generic-oauth',
      'bearer',
    ]);
    expect(merged.plugins?.[0]).toBe(plugin);
    expect(
      genericOAuthConfigs(merged.plugins![1]).map((config) => [
        config.providerId,
        config.clientId,
      ]),
    ).toEqual([
      ['platform', 'okta-id'],
      ['legacy', 'okta-id'],
      ['okta', 'okta-id'],
    ]);
    expect(merged.socialProviders?.github).toBe(socialProviders.github);
    expect([...snapshot.managedProviderIds]).toEqual(['google', 'okta']);
    expect(snapshot.entries.get('username')).toMatchObject({
      status: 'active',
      pluginIds: [],
    });
  });

  it('adds nothing beside a twoFactor() of the application code, which then decides about trusted devices', () => {
    const authenticators = {
      'two-factor': { type: 'two-factor', trustDeviceDays: 0 },
    };
    const own = twoFactor();
    expect(
      compile(authenticators, { plugins: [own] }).snapshot.plugins,
    ).toEqual([]);
    expect(
      compile(authenticators).snapshot.plugins.map(({ id }) => id),
    ).toEqual(['two-factor']);
  });

  it('leaves an application without authenticators exactly as it was', () => {
    const plugins = [genericOAuth({ config: [] }), bearer()];
    expect(compile({}, { plugins }).merged.plugins).toEqual(plugins);
    expect(compile({}, { plugins }).merged.plugins?.[0]).toBe(plugins[0]);
  });
});

describe('the rebuild queue', () => {
  it('runs one build at a time and shares one between requests made together', async () => {
    const forced: boolean[] = [];
    let running = 0;
    const gate = Promise.withResolvers<void>();
    const queue = createRebuildQueue(async (force) => {
      expect(running).toBe(0);
      running += 1;
      forced.push(force);
      await gate.promise;
      running -= 1;
    });
    const together = [queue.request(false), queue.request(true)];
    await Promise.resolve();
    await Promise.resolve();
    const later = queue.request(false);
    gate.resolve();
    await Promise.all([...together, later]);
    expect(forced).toEqual([true, false]);
  });

  it('builds again after a failure', async () => {
    const build = vi
      .fn(() => undefined)
      .mockImplementationOnce(() => {
        throw new Error('refused');
      });
    const queue = createRebuildQueue(build);
    await expect(queue.request(true)).rejects.toThrow('refused');
    await queue.request(true);
    expect(build).toHaveBeenCalledTimes(2);
  });
});

describe('the configuration of authenticators', () => {
  async function load(
    file: Record<string, unknown>,
    stored: Record<string, never> | Record<string, string | boolean> = {},
  ) {
    const config = new AppConfig().load({
      name: 'file',
      read: () =>
        Promise.resolve({
          kind: 'map' as const,
          value: { auth: { authenticators: file } },
        }),
    });
    await config.loadAll();
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: { authenticators: { username: { type: 'username' } } },
      }),
    });
    config.mergeDefaults(defaults({} as never));
    config.defineSections(defaults.sections!);
    config.registerConfigVariants([
      ...builtinAuthenticatorVariants,
      defineConfigVariant({
        section: 'auth',
        group: 'authenticators.*',
        variant: 'plain',
        fields: { appId: { type: 'string', required: true, writable: true } },
      }),
    ]);
    let snapshot: ConfigStoreSnapshot = { revision: '1', entries: stored };
    const attach = () =>
      config.attachStore({
        name: 'memory',
        shared: false,
        read: () => Promise.resolve(snapshot),
        write: (changes: readonly ConfigChange[]) => {
          const entries = { ...snapshot.entries };
          for (const change of changes)
            if (change.op === 'set') entries[change.path] = change.value;
            else delete entries[change.path];
          snapshot = {
            revision: String(Number(snapshot.revision) + 1),
            entries,
          };
          return Promise.resolve(snapshot);
        },
      });
    const set = (path: string, value: string | boolean | { type: string }) =>
      config.update([{ op: 'set', path, value }], {
        expectedRevision: config.revisions().store,
      });
    return { config, attach, set };
  }

  it('reports missing, wrong and conflicting settings by path', async () => {
    const { config } = await load({
      okta: { type: 'oidc', clientId: 'id', clientSecret: SECRET },
      github: { ...github, provider: 'example' },
      again: { type: 'username' },
      one: { ...github, provider: 'google' },
      two: { ...github, provider: 'google' },
      three: { ...github, provider: 'google', enabled: false },
      plain: { type: 'plain' },
      urls: {
        ...okta,
        discoveryUrl: 'idp.example.com',
        authorizationUrl: 'javascript:alert(1)',
        tokenUrl: 'file:///token',
        userInfoUrl: 'data:,me',
        scopes: ['openid', 1],
      },
      device: { type: 'device-authorization', clientIds: [''] },
    });
    const issues = (await config.validate()).filter(
      ({ level }) => level === 'error',
    );
    expect(
      Object.fromEntries(issues.map(({ path, message }) => [path, message])),
    ).toEqual({
      'auth.authenticators.okta.discoveryUrl':
        'Set discoveryUrl, or both authorizationUrl and tokenUrl.',
      'auth.authenticators.github.provider': 'must be an allowed value.',
      'auth.authenticators.again':
        'Only one "username" authenticator can be enabled, and "username" already is.',
      'auth.authenticators.two':
        'Social provider "google" can only be enabled once.',
      'auth.authenticators.plain.appId': 'is required.',
      ...Object.fromEntries(
        ['discoveryUrl', 'authorizationUrl', 'tokenUrl', 'userInfoUrl'].map(
          (field) => [
            `auth.authenticators.urls.${field}`,
            'must be a complete http or https URL.',
          ],
        ),
      ),
      'auth.authenticators.urls.scopes': 'must be a list of non-empty texts.',
      'auth.authenticators.device.clientIds':
        'must be a list of non-empty texts.',
    });
    expect(JSON.stringify(issues)).not.toContain(SECRET);
  });

  it('runs with a broken entry, refuses to add another and accepts other changes', async () => {
    const { config, attach, set } = await load({
      okta: { type: 'oidc', clientId: 'id', clientSecret: SECRET },
    });
    await attach();
    expect(config.status()).toMatchObject({
      errors: [],
      warnings: [
        { path: 'auth.authenticators.okta.discoveryUrl', level: 'warning' },
      ],
    });
    config.subscribe('auth', () => undefined);
    await set('auth.emailAndPassword.disableSignUp', true);
    await expect(
      set('auth.authenticators.again', { type: 'username' }),
    ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
    await expect(
      set('auth.authenticators.okta.discoveryUrl', 'javascript:alert(1)'),
    ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
    await set('auth.authenticators.okta.enabled', false);
    expect(config.get('auth.authenticators.okta.enabled')).toBe(false);
  });

  it('declares a type whose variant and registration share one conflict rule', () => {
    const declared = defineAuthenticatorVariant({
      type: 'example',
      fields: { appSecret: { type: 'string', secret: true, writable: true } },
    });
    expect(declared).toMatchObject({
      section: 'auth',
      group: 'authenticators.*',
      variant: 'example',
      writable: ['enabled', 'appSecret'],
      secret: ['appSecret'],
    });
  });

  it('refuses to publish authenticators to the browser', () => {
    expect(() =>
      defineAuthConfig({
        defaults: {},
        public: ['authenticators.github.clientId'],
      }),
    ).toThrow('must remain private');
  });
});

it.each(['/sign-in/oauth2', '/oauth2/link', '/oauth2/callback/:providerId'])(
  'guards managed providers on %s',
  (path) => {
    const hook = managedLinkingPlugin(new Set(['staff'])).hooks!.before![0]!;
    const matches = (providerId: string) =>
      hook.matcher({
        path,
        ...(path.includes('callback')
          ? { params: { providerId } }
          : { body: { providerId } }),
      } as Parameters<typeof hook.matcher>[0]);
    expect(matches('staff')).toBe(true);
    expect(matches('custom')).toBe(false);
  },
);
