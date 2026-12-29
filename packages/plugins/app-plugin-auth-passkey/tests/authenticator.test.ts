// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Application } from '@nocobase/app-server/application';
import { CachingProvider } from '@nocobase/app-server/caching';
import {
  AppConfig,
  configStoreRegistryToken,
  createAppPaths,
  defaultAppConfigs,
} from '@nocobase/app-server/config';
import { DatabaseProvider } from '@nocobase/app-server/database';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import {
  defineServerPlugins,
  resolveAppServerPlugins,
} from '@nocobase/app-server/plugins';
import authentication, {
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import {
  provisionTestDatabases,
  type ProvisionedTestDatabases,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { betterAuth } from 'better-auth';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  passkeyAuthenticator,
  passkeyVariant,
  type PasskeyEntry,
} from '../server/authenticator.js';
import passkeys from '../server/plugin.js';
import { SoftwareAuthenticator } from './helpers/software-authenticator.js';

const ORIGIN = 'https://app.example.com';
const ADA = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'ada-password-123',
};

const build = (
  values: Partial<PasskeyEntry>,
  app: { name?: string; publicOrigin?: string } = {},
) => {
  const { plugins } = passkeyAuthenticator.build(
    { type: 'passkey', ...values },
    { name: 'passkey', app: { name: 'main', publicBasePath: '/', ...app } },
  );
  const { rpName, rpID, origin } = plugins![0].options as PasskeyEntry;
  return { rpName, rpID, origin };
};

describe('the settings of the passkey authenticator', () => {
  it('takes the domain from the address of the application, and its name', () => {
    expect(build({}, { publicOrigin: ORIGIN })).toEqual({
      rpName: 'NocoBase',
      rpID: 'app.example.com',
    });
    expect(build({ rpName: ' ', rpID: '' }, { name: 'crm' })).toEqual({
      rpName: 'crm',
    });
    expect(
      build(
        {
          rpName: 'Acme',
          rpID: 'example.com',
          origin: 'https://id.example.com/',
        },
        { publicOrigin: ORIGIN },
      ),
    ).toEqual({
      rpName: 'Acme',
      rpID: 'example.com',
      origin: 'https://id.example.com',
    });
  });

  it.each([
    [
      { name: 'crm', publicOrigin: 'https://app.example.com:8443/' },
      { rpName: 'crm', rpID: 'app.example.com' },
    ],
    // Only the request tells the address here.
    [{ name: 'main' }, { rpName: 'NocoBase', rpID: 'elsewhere.example' }],
  ])('needs no setting while %j is all it knows', async (app, expected) => {
    const context = { publicBasePath: '/', ...app };
    const [{ path, placeholder }, ...others] = passkeyAuthenticator.fields!;
    expect([path, others]).toEqual(['rpName', []]);
    expect(
      typeof placeholder === 'function' ? placeholder(context) : placeholder,
    ).toBe(expected.rpName);

    const { plugins } = passkeyAuthenticator.build(
      { type: 'passkey' },
      { name: 'passkey', app: context },
    );
    const auth = betterAuth({
      baseURL: context.publicOrigin,
      secret: 'passkey-authenticator-secret-of-32-characters',
      logger: { disabled: true },
      plugins: [...plugins!],
    });
    const response = await auth.handler(
      new Request(
        'https://elsewhere.example/api/auth/passkey/generate-authenticate-options',
      ),
    );
    expect(await response.json()).toMatchObject({
      rpId: expected.rpID,
    });
  });

  it('lets a passkey add to the ways in, never be the only one', () => {
    expect(passkeyAuthenticator.multiple).toBe(false);
    expect(
      passkeyAuthenticator.build(
        { type: 'passkey' },
        { name: 'passkey', app: { name: 'main', publicBasePath: '/' } },
      ).publicSignIn,
    ).toMatchObject({ mode: 'button', countsAsFallbackSignIn: false });
  });

  it.each([
    ['a scheme in the domain', { rpID: 'https://example.com' }],
    ['a port in the domain', { rpID: 'example.com:8443' }],
    ['an IP address as the domain', { rpID: '10.0.0.1' }],
    ['another domain than the address', { rpID: 'example.org' }],
    ['a domain that only ends alike', { rpID: 'ample.com' }],
    ['an address without HTTPS', { origin: 'http://app.example.com' }],
    ['an address with a path', { origin: 'https://app.example.com/crm' }],
    ['a value of another type', { rpName: 7 as never }],
  ])('refuses %s, which no browser would accept', (_, values) => {
    expect(() => build(values, { publicOrigin: ORIGIN })).toThrow(
      /rpID|rpName|origin/u,
    );
  });

  it.each([
    ['the domain itself', 'app.example.com', []],
    ['a parent domain', 'example.com', []],
    [
      'another domain',
      'example.org',
      [['rpID', 'does not cover app.example.com, where people sign in.']],
    ],
    [
      'a domain that only ends alike',
      'ample.com',
      [['rpID', 'does not cover app.example.com, where people sign in.']],
    ],
    // Only its own problem is reported.
    ['an invalid domain', 'https://example.org', [['rpID', /a domain/u]]],
  ])(
    'checks %s against the address in the configuration',
    async (_, rpID, expected) => {
      const problems: unknown[] = [];
      const context = {
        error: (path: string, message: string) =>
          problems.push([path, message]),
      };
      for (const validate of passkeyVariant.validators)
        await validate(
          { type: 'passkey', rpID, origin: ORIGIN },
          context as never,
        );
      expect(problems).toEqual(
        expected.map(([path, message]) => [
          path,
          message instanceof RegExp ? expect.stringMatching(message) : message,
        ]),
      );
    },
  );
});

type ConfigStore = NonNullable<Parameters<AppConfig['attachStore']>[0]>;

type Entries = Awaited<ReturnType<ConfigStore['read']>>['entries'];

/** Keeps saved settings in memory. */
function memoryStore(saved: Entries = {}): ConfigStore {
  let snapshot = { revision: '1', entries: saved };
  return {
    name: 'memory',
    shared: false,
    supportsSecrets: true,
    read: () => Promise.resolve(snapshot),
    write: (changes) => {
      const entries = { ...snapshot.entries };
      for (const change of changes)
        if (change.op === 'set') entries[change.path] = change.value;
        else delete entries[change.path];
      snapshot = { revision: String(Number(snapshot.revision) + 1), entries };
      return Promise.resolve(snapshot);
    },
  };
}

class MemoryStoreProvider extends ServiceProvider<Application> {
  public readonly name = 'memory-config-store';

  public override register(): void {
    this.app.container
      .resolve(configStoreRegistryToken)
      .register('memory', () => memoryStore());
  }
}

it.each([
  ['the address of the application', undefined],
  [
    'what the deployment sets',
    { rpID: 'example.com', origin: 'https://id.example.com' },
  ],
])(
  'uses %s in place of a domain and an address saved in the settings before',
  async (_, deployed) => {
    const root = 'auth.authenticators.passkey';
    const config = new AppConfig();
    await config.loadAll();
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: {
          authenticators: deployed
            ? { passkey: { type: 'passkey', ...deployed } }
            : {},
        },
      }),
    });
    config.mergeDefaults(defaults({} as never));
    config.defineSections(defaults.sections!);
    config.registerConfigVariants([passkeyVariant]);
    const warn = vi.spyOn(console, 'warn').mockReturnValue();
    await config.attachStore(
      memoryStore({
        [`${root}.type`]: 'passkey',
        [`${root}.enabled`]: true,
        [`${root}.rpName`]: 'Acme',
        [`${root}.rpID`]: 'old.example',
        [`${root}.origin`]: 'https://old.example',
      }),
    );
    warn.mockRestore();
    expect(config.get(root)).toEqual({
      type: 'passkey',
      enabled: true,
      rpName: 'Acme',
      ...deployed,
    });
    expect(
      build(config.get(root)!, { name: 'main', publicOrigin: ORIGIN }),
    ).toEqual({
      rpName: 'Acme',
      ...(deployed ?? { rpID: 'app.example.com' }),
    });
    // Deleting the authenticator removes the ignored values as well.
    await config.update([{ op: 'unset', path: root }], {
      expectedRevision: '1',
      actor: 'test',
    });
    expect(config.storePaths()).toEqual([]);
  },
);

describe('passkeys in a running application', () => {
  let directory: string;
  let databases: ProvisionedTestDatabases;
  let app: Application;
  let config: AppConfig;
  let ada: string;

  const cookiesOf = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');
  const request = async (
    method: string,
    pathname: string,
    options: {
      readonly cookie?: string;
      readonly body?: object;
      readonly language?: string;
    } = {},
  ) => {
    const { cookie, body, language } = options;
    const response = await app.fetch(
      new Request(new URL(`/api${pathname}`, ORIGIN), {
        method,
        headers: {
          origin: ORIGIN,
          'content-type': 'application/json',
          ...(cookie ? { cookie } : {}),
          ...(language ? { 'accept-language': language } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    );
    const text = await response.text();
    return {
      status: response.status,
      body: (text ? JSON.parse(text) : undefined) as never,
      cookie: cookiesOf(response),
    };
  };

  const SETTINGS = '/authentication/settings/authenticators';
  const write = (method: string, name = '', body: object = {}) =>
    request(method, `${SETTINGS}${name && `/${name}`}`, {
      cookie: ada,
      body: { revision: config.revisions().store, ...body },
    });
  const add = (values: object = {}) =>
    write('POST', '', { name: 'passkey', type: 'passkey', values });
  const remove = (name: string) =>
    request(
      'DELETE',
      `${SETTINGS}/${name}?revision=${config.revisions().store}`,
      { cookie: ada },
    );
  const setPassword = (passwordSignIn: boolean) =>
    request('PATCH', '/authentication/settings', {
      cookie: ada,
      body: { revision: config.revisions().store, passwordSignIn },
    });
  const signInEntries = async (language?: string) =>
    (
      (await request('GET', '/authentication/signIn', { language })).body as {
        data: { name: string; label: string; mode: string }[];
      }
    ).data;

  /** Adds `device` to the account of `cookie`, as the browser does. */
  const register = async (
    device: SoftwareAuthenticator,
    cookie: string,
    name?: string,
  ) => {
    const options = await request(
      'GET',
      '/auth/passkey/generate-register-options',
      { cookie },
    );
    if (options.status !== 200) return options;
    return request('POST', '/auth/passkey/verify-registration', {
      cookie: `${cookie}; ${options.cookie}`,
      body: { response: device.register(options.body), name },
    });
  };
  const signIn = async (device: SoftwareAuthenticator) => {
    const options = await request(
      'GET',
      '/auth/passkey/generate-authenticate-options',
    );
    if (options.status !== 200) return options;
    return request('POST', '/auth/passkey/verify-authentication', {
      cookie: options.cookie,
      body: { response: device.authenticate(options.body) },
    });
  };
  const mine = async (cookie = ada) =>
    (await request('GET', '/auth/passkey/list-user-passkeys', { cookie }))
      .body as { id: string; name: string }[];
  const signUp = async (email: string) => {
    const answer = await request('POST', '/auth/sign-up/email', {
      body: { ...ADA, email },
    });
    if (answer.status !== 200) throw new Error(JSON.stringify(answer.body));
    return answer;
  };

  beforeAll(async () => {
    directory = mkdtempSync(path.join(tmpdir(), 'passkey-authenticator-'));
    databases = await provisionTestDatabases();
    config = new AppConfig();
    await config.loadAll();
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: {
          secret: 'passkey-authenticator-secret-of-32-characters',
          emailAndPassword: { enabled: true, autoSignIn: true },
          session: { storeSessionInDatabase: true },
          rateLimit: { enabled: false },
          authenticators: {
            github: {
              type: 'social',
              provider: 'github',
              enabled: false,
              clientId: 'github-id',
              clientSecret: 'github-secret',
            },
          },
        },
      }),
    });
    config.mergeDefaults({
      ...defaults({} as never),
      app: {
        name: 'main',
        publicOrigin: ORIGIN,
        publicBasePath: '/',
        internalBasePath: '',
        publicApiUrl: '/api',
      },
      caching: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
      config: { store: { type: 'memory' } },
      database: {
        default: 'main',
        connections: {
          main: {
            ...databases.connectionConfig(),
            schemaManagement: 'managed',
          },
        },
      },
      snowflake: { workerId: 0 },
    });
    config.defineSections(defaults.sections!);
    app = new Application({
      config,
      paths: createAppPaths({ rootDir: directory }),
    });
    app.addServiceProvider(MemoryStoreProvider);
    for (const token of [
      authenticationSettingsAccessToken,
      authenticationSettingsConfigureAccessToken,
    ])
      app.container.singleton(token, () => async (_context, next) => {
        await next();
      });
    app.addServiceProvider(DatabaseProvider);
    app.addServiceProvider(CachingProvider);
    app.addServiceProvider(IdGeneratorProvider);
    app.addServiceProvider(I18nProvider);
    app.addHttpMiddleware(i18nHttpMiddleware);
    app.addApplicationLocales({
      'en-US': () => Promise.resolve({ default: {} }),
      'zh-CN': () => Promise.resolve({ default: {} }),
    });
    const plugins = resolveAppServerPlugins(
      directory,
      defineServerPlugins([authentication, passkeys]),
    );
    for (const { definition } of plugins.plugins)
      config.registerConfigVariants(definition.configVariants ?? []);
    app.addServerPlugins(plugins);
    await app.start();
    ada = (await signUp(ADA.email)).cookie;
  }, 60_000);

  afterAll(async () => {
    await app?.shutdown();
    await databases?.drop();
    rmSync(directory, { recursive: true, force: true });
  });

  it('serves no passkeys until an administrator adds them, once, with settings that work', async () => {
    expect(
      (await register(new SoftwareAuthenticator(ORIGIN), ada)).status,
    ).toBe(404);
    // Only the deployment sets these.
    expect(await add({ rpID: 'example.com' })).toMatchObject({ status: 400 });
    expect(await add({ origin: ORIGIN })).toMatchObject({ status: 400 });
    expect(await signInEntries()).toEqual([]);

    expect(await add()).toMatchObject({
      status: 201,
      body: { data: { status: 'active' } },
    });
    expect(await signInEntries()).toEqual([
      {
        name: 'passkey',
        type: 'passkey',
        label: 'Passkey',
        mode: 'button',
      },
    ]);
    expect((await signInEntries('zh-CN'))[0].label).toBe('通行密钥（Passkey）');
    const { body } = await request('GET', SETTINGS, { cookie: ada });
    const { data, meta } = body as {
      data: { name: string; values: object }[];
      meta: { authenticatorTypes: { type: string; addable: boolean }[] };
    };
    expect(
      meta.authenticatorTypes.find(({ type }) => type === 'passkey'),
    ).toMatchObject({
      addable: false,
      fields: [{ path: 'rpName', placeholder: 'NocoBase' }],
    });
    // What the form shows for an empty setting is not saved.
    expect(data.find(({ name }) => name === 'passkey')!.values).toEqual({});
    expect(
      await write('POST', '', { name: 'second', type: 'passkey', values: {} }),
    ).toMatchObject({ status: 400 });
  });

  it('adds a passkey, signs in with it, and renames and deletes it', async () => {
    // As long a credential ID as an authenticator may use.
    const laptop = new SoftwareAuthenticator(ORIGIN, 1023);
    expect(await register(laptop, ada, 'Laptop')).toMatchObject({
      status: 200,
    });
    const [added] = await mine();
    expect(added).toMatchObject({
      name: 'Laptop',
      deviceType: 'multiDevice',
      backedUp: true,
      createdAt: expect.any(String),
    });

    const signedIn = await signIn(laptop);
    expect(signedIn).toMatchObject({
      status: 200,
      body: { user: { email: ADA.email } },
    });
    expect(
      (await request('GET', '/auth/get-session', { cookie: signedIn.cookie }))
        .body,
    ).toMatchObject({ user: { email: ADA.email } });
    // The counter of the passkey moved on, so signing in goes on working.
    expect(await signIn(laptop)).toMatchObject({ status: 200 });

    // Somebody else sees none of it.
    const eve = (await signUp('eve@example.com')).cookie;
    expect(await mine(eve)).toEqual([]);
    for (const [action, body] of [
      ['update-passkey', { id: added.id, name: 'Mine' }],
      ['delete-passkey', { id: added.id }],
    ] as const)
      expect(
        (
          await request('POST', `/auth/passkey/${action}`, {
            cookie: eve,
            body,
          })
        ).status,
      ).toBe(401);

    await request('POST', '/auth/passkey/update-passkey', {
      cookie: ada,
      body: { id: added.id, name: 'Work laptop' },
    });
    expect(await mine()).toMatchObject([{ name: 'Work laptop' }]);
    await request('POST', '/auth/passkey/delete-passkey', {
      cookie: ada,
      body: { id: added.id },
    });
    expect(await mine()).toEqual([]);
    expect(await signIn(laptop)).toMatchObject({
      status: 401,
      body: { code: 'PASSKEY_NOT_FOUND' },
    });
  });

  it('refuses a passkey used at another address', async () => {
    expect(
      await register(new SoftwareAuthenticator('https://evil.example'), ada),
    ).toMatchObject({
      status: 400,
      body: { code: 'FAILED_TO_VERIFY_REGISTRATION' },
    });
  });

  it('applies a changed name at once, but no other domain, and keeps passkeys while it is off', async () => {
    const phone = new SoftwareAuthenticator(ORIGIN);
    await register(phone, ada, 'Phone');
    expect(
      await write('PATCH', 'passkey', {
        values: { rpName: 'Acme' },
      }),
    ).toMatchObject({ status: 200 });
    expect(
      (
        await request('GET', '/auth/passkey/generate-register-options', {
          cookie: ada,
        })
      ).body,
    ).toMatchObject({ rp: { name: 'Acme', id: 'app.example.com' } });

    expect(
      await write('PATCH', 'passkey', { values: { rpID: 'example.com' } }),
    ).toMatchObject({ status: 400 });

    await write('PATCH', 'passkey', { enabled: false });
    expect((await signIn(phone)).status).toBe(404);
    expect(await signInEntries()).toEqual([]);
    await write('PATCH', 'passkey', { enabled: true });
    expect(await signIn(phone)).toMatchObject({ status: 200 });
  });

  it('never counts as the last way in, for the application or for a person', async () => {
    const LAST = {
      status: 400,
      body: { error: { reason: 'AUTHENTICATION_LAST_SIGN_IN_METHOD' } },
    };
    // Password sign-in and passkeys are on.
    expect(await setPassword(false)).toMatchObject(LAST);
    expect(await write('PATCH', 'github', { enabled: true })).toMatchObject({
      status: 200,
    });
    expect(await setPassword(false)).toMatchObject({ status: 200 });
    // GitHub and passkeys are left.
    expect(await write('PATCH', 'github', { enabled: false })).toMatchObject(
      LAST,
    );

    const { id: userId } = (
      (await request('GET', '/auth/get-session', { cookie: ada })).body as {
        user: { id: string };
      }
    ).user;
    expect(await mine()).toHaveLength(1);
    const now = new Date();
    await app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.insertInto('account')
      .values({
        id: 'ada-github',
        accountId: '42',
        providerId: 'github',
        userId,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    expect(
      await request('POST', '/auth/unlink-account', {
        cookie: ada,
        body: { accountId: 'ada-github' },
      }),
    ).toMatchObject({
      status: 400,
      body: { code: 'FAILED_TO_UNLINK_LAST_ACCOUNT' },
    });

    expect(await setPassword(true)).toMatchObject({ status: 200 });
    expect(await remove('passkey')).toMatchObject({ status: 200 });
    expect(await signInEntries()).toEqual([
      expect.objectContaining({ name: 'github' }),
    ]);
  });
});
