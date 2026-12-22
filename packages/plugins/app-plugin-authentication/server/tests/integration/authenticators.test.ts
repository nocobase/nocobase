// @vitest-environment node
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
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
  defineServerPlugin,
  defineServerPlugins,
  resolveAppServerPlugins,
  type AppPluginApplication,
} from '@nocobase/app-server/plugins';
import { createDefaultCachingConfig } from '@nocobase/caching';
import type {
  ConfigChange,
  ConfigStore,
  ConfigStoreSnapshot,
} from '@nocobase/config';
import {
  provisionTestDatabases,
  type ProvisionedTestDatabases,
} from '@nocobase/app-testing/server';
import { ServiceProvider } from '@nocobase/service-provider';
import type { BetterAuthPlugin } from 'better-auth';
import { createAuthEndpoint } from 'better-auth/api';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defineAuthenticatorVariant } from '../../authenticators/conflicts.js';
import type { AuthenticatorEntry } from '../../authenticators/types.js';
import { defineAuthConfig } from '../../config.js';
import authentication from '../../plugin.js';
import { authenticationSettingsServiceToken } from '../../settings-service.js';
import { authenticationToken, authenticatorTypesToken } from '../../tokens.js';

const ORIGIN = 'http://localhost';
const PING = '@nocobase/test-authenticator-ping';
const DEVICE_CODES = '@nocobase/test-authenticator-device-codes';
const ADA = {
  name: 'Ada',
  email: 'ada@example.com',
  username: 'ada',
  password: 'ada-password-123',
};

/** One endpoint, so a request tells whether the plugin that adds it is on. */
const ping = (): BetterAuthPlugin => ({
  id: 'ping',
  endpoints: {
    ping: createAuthEndpoint('/ping', { method: 'GET' }, (context) =>
      Promise.resolve(context.json({ pong: true })),
    ),
  },
});

interface PingEntry extends AuthenticatorEntry {
  readonly refused?: boolean;
}

/** A plugin that compiles, and that Better Auth fails to start with. */
const unusable = (): BetterAuthPlugin => ({
  id: 'ping',
  get middlewares(): never {
    throw new Error('Better Auth cannot use this plugin.');
  },
});

/** Another plugin's authenticator type, registered at boot wherever the plugin stands in the application's list. */
class PingProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = PING;
  private release?: () => void;

  public override boot(): Promise<void> {
    // Whoever builds Better Auth first must not decide which authenticators it gets.
    this.app.container.resolve(authenticationToken);
    this.release = this.app.container
      .resolve(authenticatorTypesToken)
      .register<PingEntry>({
        type: 'ping',
        build: ({ refused }) => ({ plugins: [refused ? unusable() : ping()] }),
      });
    return Promise.resolve();
  }

  public unregister(): void {
    this.release?.();
  }

  public override shutdown(): Promise<void> {
    this.unregister();
    return Promise.resolve();
  }
}

/** The two plugins as installed packages: a manifest each, and the migration of the table device codes are kept in. */
function testPlugins(directory: string) {
  const baseDir = (packageName: string) => {
    const root = path.join(directory, packageName);
    mkdirSync(root, { recursive: true });
    writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({ name: packageName, version: '1.0.0', type: 'module' }),
    );
    return root;
  };
  const deviceCodes = baseDir(DEVICE_CODES);
  symlinkSync(
    path.join(import.meta.dirname, 'fixtures/device-code-migrations'),
    path.join(deviceCodes, 'migrations'),
  );
  return {
    ping: defineServerPlugin({
      baseDir: baseDir(PING),
      packageName: PING,
      configVariants: [
        defineAuthenticatorVariant({
          type: 'ping',
          fields: { refused: { type: 'boolean', writable: true } },
        }),
      ],
      serviceProviders: [PingProvider],
    }),
    deviceCodes: defineServerPlugin({
      baseDir: deviceCodes,
      packageName: DEVICE_CODES,
      database: { migrations: './migrations' },
    }),
  };
}

/** A store two application instances share, as two processes share the database. */
function sharedStore(): ConfigStore {
  let snapshot: ConfigStoreSnapshot = { revision: '1', entries: {} };
  return {
    name: 'memory',
    shared: true,
    supportsSecrets: true,
    read: () => Promise.resolve(snapshot),
    write: (changes: readonly ConfigChange[]) => {
      const entries = { ...snapshot.entries };
      for (const change of changes)
        if (change.op === 'set') entries[change.path] = change.value;
        else delete entries[change.path];
      snapshot = { revision: String(Number(snapshot.revision) + 1), entries };
      return Promise.resolve(snapshot);
    },
  };
}

describe('authenticators of a running application', () => {
  let directory: string;
  let databases: ProvisionedTestDatabases;
  let idp: Server;
  let idpOrigin: string;
  const applications: Application[] = [];
  let first: { app: Application; config: AppConfig };
  let second: typeof first;

  const start = async (
    store: ConfigStore,
    plugins: Parameters<typeof defineServerPlugins>[0],
  ) => {
    const config = new AppConfig();
    await config.loadAll();
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: {
          secret: 'authenticators-test-secret-of-32-characters',
          emailAndPassword: { enabled: true, autoSignIn: true },
          session: { storeSessionInDatabase: true },
          authenticators: {
            username: { type: 'username' },
            device: { type: 'device-authorization', clientIds: ['test-cli'] },
            ping: { type: 'ping' },
          },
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
      caching: createDefaultCachingConfig(),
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
      snowflake: { workerId: applications.length },
    });
    config.defineSections(defaults.sections!);
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: directory }),
    });
    app.addServiceProvider(
      class extends ServiceProvider<Application> {
        public readonly name = 'memory-config-store';
        public override register(): void {
          this.app.container
            .resolve(configStoreRegistryToken)
            .register('memory', () => store);
        }
      },
    );
    app.addServiceProvider(DatabaseProvider);
    app.addServiceProvider(CachingProvider);
    app.addServiceProvider(IdGeneratorProvider);
    const resolved = resolveAppServerPlugins(
      directory,
      defineServerPlugins(plugins),
    );
    for (const { definition } of resolved.plugins)
      config.registerConfigVariants(definition.configVariants ?? []);
    app.addServerPlugins(resolved);
    applications.push(app);
    await app.start();
    return { app, config };
  };

  const post = (
    app: Application,
    pathname: string,
    body: unknown,
  ): Promise<Response> =>
    Promise.resolve(
      app.fetch(
        new Request(new URL(`/api/auth${pathname}`, ORIGIN), {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin: ORIGIN },
          body: JSON.stringify(body),
        }),
      ),
    );
  const pong = async (app: Application) =>
    (await app.fetch(new Request(`${ORIGIN}/api/auth/ping`))).status;
  const passwordSignIn = async (app: Application) =>
    (
      await post(app, '/sign-in/email', {
        email: ADA.email,
        password: ADA.password,
      })
    ).status;
  const socialUrl = async (app: Application, provider: string) => {
    const response = await post(app, '/sign-in/social', {
      provider,
      callbackURL: '/',
      disableRedirect: true,
    });
    return response.ok
      ? new URL(((await response.json()) as { url: string }).url)
      : response.status;
  };
  /** Saves through the first instance and lets the second see the store changed, as its watcher does. */
  const save = async (values: Record<string, unknown>) => {
    await first.config.update(
      Object.entries(values).map(([name, value]) => ({
        op: 'set',
        path: `auth.authenticators.${name}`,
        value: value as never,
      })),
      { expectedRevision: first.config.revisions().store },
    );
    await second.config.reload();
  };

  beforeAll(async () => {
    directory = mkdtempSync(path.join(tmpdir(), 'authenticators-'));
    databases = await provisionTestDatabases();
    idp = createServer((request, response) => {
      // An identity provider that accepts the connection and never answers.
      if (request.url?.startsWith('/silent')) return;
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify({
          issuer: idpOrigin,
          authorization_endpoint: `${idpOrigin}/authorize`,
          token_endpoint: `${idpOrigin}/token`,
          userinfo_endpoint: `${idpOrigin}/userinfo`,
        }),
      );
    });
    await new Promise<void>((resolve) => idp.listen(0, '127.0.0.1', resolve));
    idpOrigin = `http://127.0.0.1:${(idp.address() as AddressInfo).port}`;
    const store = sharedStore();
    const { ping: pinging, deviceCodes } = testPlugins(directory);
    first = await start(store, [authentication, deviceCodes, pinging]);
    second = await start(store, [deviceCodes, pinging, authentication]);
    const signUp = await post(first.app, '/sign-up/email', ADA);
    if (!signUp.ok) throw new Error(`Sign-up failed: ${await signUp.text()}`);
  }, 60_000);

  afterAll(async () => {
    for (const app of applications) await app.shutdown();
    idp?.closeAllConnections();
    idp?.close();
    await databases?.drop();
    rmSync(directory, { recursive: true, force: true });
  });

  it('assembles the same authenticators whatever the order of the plugins', async () => {
    for (const { app } of [first, second]) {
      expect(await pong(app)).toBe(200);
      expect(
        (await post(app, '/device/code', { client_id: 'test-cli' })).status,
      ).toBe(200);
      expect(
        (await post(app, '/device/code', { client_id: 'another-cli' })).status,
      ).toBe(400);
    }
  });

  it('applies a saved authenticator at once, on every instance', async () => {
    await save({
      github: {
        type: 'social',
        provider: 'github',
        clientId: 'github-id',
        clientSecret: 'github-secret',
      },
      okta: {
        type: 'oidc',
        discoveryUrl: `${idpOrigin}/.well-known/openid-configuration`,
        clientId: 'okta-id',
        clientSecret: 'okta-secret',
      },
      keycloak: {
        type: 'oidc',
        authorizationUrl: `${idpOrigin}/keycloak/authorize`,
        tokenUrl: `${idpOrigin}/keycloak/token`,
        clientId: 'keycloak-id',
        clientSecret: 'keycloak-secret',
      },
    });
    for (const { app } of [first, second]) {
      const github = (await socialUrl(app, 'github')) as URL;
      expect(github.searchParams.get('client_id')).toBe('github-id');
      // Discovered at the first sign-in that names the provider.
      const okta = (await socialUrl(app, 'okta')) as URL;
      expect(`${okta.origin}${okta.pathname}`).toBe(`${idpOrigin}/authorize`);
      expect(okta.searchParams.get('redirect_uri')).toContain(
        '/api/auth/callback/okta',
      );
      const keycloak = (await socialUrl(app, 'keycloak')) as URL;
      expect(keycloak.pathname).toBe('/keycloak/authorize');
    }

    await save({
      'github.enabled': false,
      'okta.enabled': false,
      'device.enabled': false,
      'ping.enabled': false,
    });
    for (const { app } of [first, second]) {
      expect(await socialUrl(app, 'github')).toBe(404);
      expect(await socialUrl(app, 'okta')).toBe(404);
      expect(await socialUrl(app, 'keycloak')).toBeInstanceOf(URL);
      expect(
        (await post(app, '/device/code', { client_id: 'test-cli' })).status,
      ).toBe(404);
      expect(await pong(app)).toBe(404);
      expect(await passwordSignIn(app)).toBe(200);
    }

    await save({
      'device.enabled': true,
      'device.clientIds': ['another-cli'],
      'ping.enabled': true,
    });
    for (const { app } of [first, second])
      expect(
        (await post(app, '/device/code', { client_id: 'another-cli' })).status,
      ).toBe(200);
  });

  it('keeps password sign-in fast while an identity provider does not answer', async () => {
    await save({
      silent: {
        type: 'oidc',
        discoveryUrl: `${idpOrigin}/silent`,
        clientId: 'silent-id',
        clientSecret: 'silent-secret',
      },
    });
    // Building Better Auth waits for no discovery; the test's own time limit is what a wait would exceed.
    expect(await passwordSignIn(first.app)).toBe(200);
    await save({ 'silent.enabled': false });
  });

  it('turns signing in with a username off and on, and keeps the usernames', async () => {
    const byUsername = async (app: Application) =>
      (
        await post(app, '/sign-in/username', {
          username: ADA.username,
          password: ADA.password,
        })
      ).status;
    expect(await byUsername(first.app)).toBe(200);
    await save({ 'username.enabled': false });
    expect(await byUsername(first.app)).toBe(404);
    expect(await byUsername(second.app)).toBe(404);
    const response = await post(first.app, '/sign-in/email', ADA);
    expect(await response.json()).toMatchObject({
      user: { username: ADA.username },
    });
    await save({ 'username.enabled': true });
    expect(await byUsername(second.app)).toBe(200);
  });

  it('names the authenticator that turns a method on as where it comes from', async () => {
    const { methods } = await first.app.container
      .resolve(authenticationSettingsServiceToken)
      .read();
    const origin = (id: string) =>
      methods.find((method) => method.id === id)?.origin;
    expect(origin('device')).toEqual({
      path: 'auth.authenticators.device',
      source: 'store',
    });
    expect(origin('sso')).toEqual({
      path: 'auth.authenticators.keycloak',
      source: 'store',
    });
  });

  it('keeps describing the running sign-in methods when Better Auth refuses a change', async () => {
    const device = async () =>
      (
        await first.app.container
          .resolve(authenticationSettingsServiceToken)
          .read()
      ).methods.find(({ id }) => id === 'device');
    const code = async () =>
      (await post(first.app, '/device/code', { client_id: 'another-cli' }))
        .status;
    const before = await device();
    expect(before).toMatchObject({ status: 'enabled' });
    await save({ 'device.enabled': false, 'ping.refused': true }).catch(
      () => undefined,
    );
    expect(first.config.get('auth.authenticators.device.enabled')).toBe(false);
    expect(await code()).toBe(200);
    expect(await pong(first.app)).toBe(200);
    expect(await device()).toEqual(before);

    await save({ 'ping.refused': false });
    expect(await code()).toBe(404);
    expect(await pong(first.app)).toBe(200);
    expect(await device()).toMatchObject({ status: 'notConfigured' });
    await save({ 'device.enabled': true });
  });

  it('follows a type that is removed and leaves the other methods alone', async () => {
    const provider = (
      first.app as unknown as {
        providerRegistry: { providers: { provider: { name: string } }[] };
      }
    ).providerRegistry.providers.find(
      ({ provider: { name } }) => name === PING,
    )!.provider as unknown as PingProvider;
    expect(await pong(first.app)).toBe(200);
    provider.unregister();
    expect(await passwordSignIn(first.app)).toBe(200);
    expect(await pong(first.app)).toBe(404);
  });
});
