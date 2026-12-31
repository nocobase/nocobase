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
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import {
  defineServerPlugins,
  resolveAppServerPlugins,
} from '@nocobase/app-server/plugins';
import authentication, {
  defineAuthConfig,
  signInMethodsToken,
} from '@nocobase/app-plugin-authentication/server';
import {
  authenticatorAdministrationToken,
  requestText,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  provisionTestDatabases,
  type ProvisionedTestDatabases,
} from '@nocobase/app-testing/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import apiKeys from '../server/plugin.js';
import { scopedApiKeysToken } from '../server/tokens.js';

const ORIGIN = 'http://localhost';
const USER = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'ada-password-123',
};

type ConfigStore = NonNullable<Parameters<AppConfig['attachStore']>[0]>;

/** Keeps saved settings in memory. */
class MemoryStoreProvider extends ServiceProvider<Application> {
  public readonly name = 'memory-config-store';

  public override register(): void {
    let snapshot: Awaited<ReturnType<ConfigStore['read']>> = {
      revision: '1',
      entries: {},
    };
    this.app.container
      .resolve(configStoreRegistryToken)
      .register('memory', () => ({
        name: 'memory',
        shared: false,
        read: () => Promise.resolve(snapshot),
        write: (changes) => {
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
      }));
  }
}

describe('the api-key authenticator', () => {
  let directory: string;
  let databases: ProvisionedTestDatabases;
  let app: Application;
  let config: AppConfig;
  let cookie: string;

  const request = (
    pathname: string,
    headers: Record<string, string>,
    json?: unknown,
  ): Promise<Response> =>
    Promise.resolve(
      app.fetch(
        new Request(new URL(pathname, ORIGIN), {
          method: json === undefined ? 'GET' : 'POST',
          headers: {
            origin: ORIGIN,
            'content-type': 'application/json',
            ...headers,
          },
          ...(json === undefined ? {} : { body: JSON.stringify(json) }),
        }),
      ),
    );
  const createKey = (name: string) =>
    request('/api/auth/api-key/create', { cookie }, { name });
  const signedInAs = async (key: string) => {
    const response = await request('/api/auth/get-session', {
      'x-api-key': key,
    });
    const session = (await response.json()) as {
      user: { email: string };
    } | null;
    return session?.user.email;
  };
  const enable = (enabled: boolean) =>
    config.update(
      [
        {
          op: 'set',
          path: 'auth.authenticators.api-key.enabled',
          value: enabled,
        },
      ],
      { expectedRevision: config.revisions().store },
    );
  const state = () =>
    app.container
      .resolve(signInMethodsToken)
      .list()
      .find(({ id }) => id === 'api-key')
      ?.describe();

  beforeAll(async () => {
    directory = mkdtempSync(path.join(tmpdir(), 'api-key-authenticator-'));
    databases = await provisionTestDatabases();
    config = new AppConfig();
    await config.loadAll();
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: {
          secret: 'api-key-authenticator-secret-of-32-characters',
          emailAndPassword: { enabled: true, autoSignIn: true },
          session: { storeSessionInDatabase: true },
          // Off at the start: turning it on later must be the same as starting with it.
          authenticators: { 'api-key': { type: 'api-key', enabled: false } },
        },
      }),
    });
    config.mergeDefaults({
      ...defaults({} as never),
      app: {
        name: 'main',
        publicBasePath: '/',
        internalBasePath: '',
        publicApiUrl: '/api',
      },
      apiKeys: { allowSameAsMe: true },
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
    app.addServiceProvider(DatabaseProvider);
    app.addServiceProvider(CachingProvider);
    app.addServiceProvider(IdGeneratorProvider);
    const plugins = resolveAppServerPlugins(
      directory,
      defineServerPlugins([authentication, apiKeys]),
    );
    for (const { definition } of plugins.plugins)
      config.registerConfigVariants(definition.configVariants ?? []);
    app.addServerPlugins(plugins);
    await app.start();
    const signUp = await request('/api/auth/sign-up/email', {}, USER);
    if (!signUp.ok) throw new Error(`Sign-up failed: ${await signUp.text()}`);
    cookie = signUp.headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');
  }, 60_000);

  afterAll(async () => {
    await app?.shutdown();
    await databases?.drop();
    rmSync(directory, { recursive: true, force: true });
  });

  it('accepts keys only while it is on, and accepts the same key again', async () => {
    expect(state()).toEqual({ status: 'notConfigured' });
    expect((await createKey('early')).status).toBe(404);

    await enable(true);
    expect(state()).toEqual({
      status: 'enabled',
      configPath: 'auth.authenticators',
    });
    const created = await createKey('first');
    expect(created.status).toBe(200);
    const { key } = (await created.json()) as { key: string };
    expect(await signedInAs(key)).toBe(USER.email);

    await enable(false);
    expect(await signedInAs(key)).toBeUndefined();
    await enable(true);
    expect(await signedInAs(key)).toBe(USER.email);
  });

  it('is listed in the settings, and turned off and restored there', async () => {
    const settings = app.container.resolve(authenticatorAdministrationToken);
    const text = requestText({ get: () => undefined } as never);
    const listed = async () =>
      (await settings.list(text, { canConfigure: true })).data.find(
        ({ name }) => name === 'api-key',
      );
    const change = (input: { enabled?: boolean; restore?: boolean }) =>
      settings.update(
        text,
        'api-key',
        { revision: config.revisions().store, ...input },
        'ada',
      );
    await change({ enabled: true });
    expect(await listed()).toMatchObject({
      type: 'api-key',
      typeLabel: 'API key',
      enabled: true,
      status: 'active',
      source: 'code',
      deletable: false,
      restorable: true,
    });
    await change({ enabled: false });
    expect(state()).toEqual({ status: 'notConfigured' });
    expect(await listed()).toMatchObject({
      enabled: false,
      status: 'disabled',
    });
    await change({ restore: true });
    expect(await listed()).toMatchObject({ restorable: false });
    await enable(true);
    expect(state()).toMatchObject({ status: 'enabled' });
  });

  it('holds Better Auth’s own key creation to the application’s policy after it was turned off and on', async () => {
    await enable(false);
    await enable(true);
    const release = app.container
      .resolve(scopedApiKeysToken)
      .setOwnKeyPolicy(() => Promise.resolve(false));
    try {
      expect((await createKey('refused')).status).toBe(403);
    } finally {
      release();
    }
    expect((await createKey('allowed')).status).toBe(200);
  });
});
