// @vitest-environment node
import { generateKeyPairSync, sign } from 'node:crypto';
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
  envString,
} from '@nocobase/app-server/config';
import { DatabaseProvider } from '@nocobase/app-server/database';
import { databaseManagerToken } from '@nocobase/db';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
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
import { genericOAuth } from 'better-auth/plugins';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { testOidcConnection } from '../../authenticators/oidc-test.js';
import { authenticatorAdministrationToken } from '../../authenticators/administration.js';
import { defineAuthenticatorVariant } from '../../authenticators/conflicts.js';
import type {
  AuthenticatorEntry,
  AuthenticatorType,
} from '../../authenticators/types.js';
import { defineAuthConfig } from '../../config.js';
import authentication from '../../plugin.js';
import { serverText } from '../../request-text.js';
import { authenticationSettingsServiceToken } from '../../settings-service.js';
import {
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
  authenticationToken,
  authenticatorTypesToken,
  signInMethodsToken,
} from '../../tokens.js';
import { totp } from './support.js';
import type {
  AuthenticatorListMeta,
  AuthenticatorView,
} from '../../../shared/authenticators.js';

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

/** Two providers under one entry, of which the sign-in page shows the first under the type's translated name. */
interface AcmeEntry extends AuthenticatorEntry {
  readonly clientId: string;
  readonly fallback?: boolean;
}
const acme: AuthenticatorType<AcmeEntry> = {
  type: 'acme',
  label: serverText('authenticators.types.oidc'),
  build: ({ clientId, fallback }, { name }) => {
    const provider = (providerId: string, title: string) => ({
      providerId,
      name: title,
      clientId,
      clientSecret: 'acme-secret',
      authorizationUrl: 'https://acme.example.com/authorize',
      tokenUrl: 'https://acme.example.com/token',
    });
    return {
      plugins: [
        genericOAuth({ config: [provider(`${name}-partners`, 'Partners')] }),
      ],
      oauth: provider(name, 'Acme'),
      publicSignIn: { provider: name, countsAsFallbackSignIn: fallback },
    };
  },
};

/** Another plugin's authenticator types, registered at boot wherever the plugin stands in the application's list. */
class PingProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = PING;
  private release?: () => void;
  private releaseAcme?: () => void;

  public override boot(): Promise<void> {
    // Whoever builds Better Auth first must not decide which authenticators it gets.
    this.app.container.resolve(authenticationToken);
    this.release = this.app.container
      .resolve(authenticatorTypesToken)
      .register<PingEntry>({
        type: 'ping',
        build: ({ refused }) => ({ plugins: [refused ? unusable() : ping()] }),
      });
    this.releaseAcme = this.app.container
      .resolve(authenticatorTypesToken)
      .register(acme);
    return Promise.resolve();
  }

  public unregister(): void {
    this.release?.();
  }

  public override shutdown(): Promise<void> {
    this.unregister();
    this.releaseAcme?.();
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
        defineAuthenticatorVariant({
          type: 'acme',
          multiple: true,
          fields: {
            clientId: { type: 'string', writable: true },
            fallback: { type: 'boolean', writable: true },
          },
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
  /** Another server, which records whatever it is sent. */
  let stranger: Server;
  let strangerOrigin: string;
  const strangerReceived: string[] = [];
  const signingKey = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const applications: Application[] = [];
  let first: { app: Application; config: AppConfig };
  let second: typeof first;
  let startedWith: Parameters<typeof defineServerPlugins>[0];

  const start = async (
    store: ConfigStore,
    plugins: Parameters<typeof defineServerPlugins>[0],
  ) => {
    const config = new AppConfig();
    await config.loadAll();
    const deployed = {
      type: 'oidc',
      enabled: false,
      discoveryUrl: `${idpOrigin}/.well-known/openid-configuration`,
      clientId: 'okta-id',
    };
    const defaults = defaultAppConfigs({
      auth: defineAuthConfig({
        defaults: {
          secret: 'authenticators-test-secret-of-32-characters',
          emailAndPassword: { enabled: true, autoSignIn: true },
          session: { storeSessionInDatabase: true },
          authenticators: {
            username: { type: 'username' },
            device: { type: 'device-authorization', clientIds: ['test-cli'] },
            'two-factor': { type: 'two-factor', enabled: false },
            ping: { type: 'ping' },
            // Defined by the deployment, one with its secret in an environment variable.
            corp: { ...deployed, clientSecret: 'okta-secret' },
            locked: deployed,
          },
        },
        env: {
          TEST_LOCKED_SECRET: envString('authenticators.locked.clientSecret', {
            secret: true,
          }),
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
      messaging: {},
      userSync: {
        sources: {
          k3f9: {
            connectionMode: 'authenticator',
            name: 'Head office',
            authenticator: '',
          },
        },
      },
    });
    config.defineSections(defaults.sections!);
    await config.loadSectionEnvironment({ TEST_LOCKED_SECRET: 'okta-secret' });
    // A setting of another plugin that names an authenticator, as a notification channel does.
    config.defineSections(
      new Map([
        [
          'messaging',
          {
            writable: ['signInWith'],
            apply: [{ signInWith: 'live' }],
            fields: {
              signInWith: {
                type: 'string',
                references: 'auth.authenticators',
              },
            },
          } as const,
        ],
        // The sources of the user sync plugin, whose keys are random and whose name is a setting. This plugin knows them by
        // their section only.
        [
          'userSync',
          {
            writable: [
              'sources.*.connectionMode',
              'sources.*.name',
              'sources.*.authenticator',
            ],
            apply: [{ 'sources.**': 'live' }],
            fields: {
              'sources.*.authenticator': {
                type: 'string',
                references: 'auth.authenticators',
              },
            },
            dynamicEntries: { 'sources.*': { keyPattern: '^[a-z0-9]+$' } },
            variants: {
              'sources.*': {
                by: 'connectionMode',
                fields: { authenticator: ['name', 'authenticator'] },
              },
            },
          } as const,
        ],
      ]),
    );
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
    // Stands in for the authorization plugin's check of the settings.
    for (const token of [
      authenticationSettingsAccessToken,
      authenticationSettingsConfigureAccessToken,
    ])
      app.container.singleton(token, () => async (context, next) => {
        if (context.get('auth')?.user.email !== ADA.email)
          return context.json({ error: { status: 'PERMISSION_DENIED' } }, 403);
        await next();
      });
    app.addServiceProvider(DatabaseProvider);
    app.addServiceProvider(CachingProvider);
    app.addServiceProvider(IdGeneratorProvider);
    app.addServiceProvider(I18nProvider);
    app.addHttpMiddleware(i18nHttpMiddleware);
    // An application offers the languages its own translations are in.
    app.addApplicationLocales({
      'en-US': () => Promise.resolve({ default: {} }),
      'zh-CN': () => Promise.resolve({ default: {} }),
    });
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
      if (request.url === '/discovery-redirect') {
        response.writeHead(302, { location: idpOrigin + '/discovery' }).end();
        return;
      }
      if (request.url === '/redirect') {
        response.writeHead(307, { location: idpOrigin + '/token' }).end();
        return;
      }
      if (request.url === '/token') {
        let body = '';
        request.on('data', (chunk: Buffer) => (body += chunk.toString()));
        request.on('end', () => {
          const form = new URLSearchParams(body);
          // The client may identify itself in the body or in the header.
          const secret =
            form.get('client_secret') ??
            Buffer.from(
              request.headers.authorization?.split(' ')[1] ?? '',
              'base64',
            )
              .toString()
              .split(':')[1];
          const code = form.get('code') ?? '';
          const refused =
            secret !== 'okta-secret'
              ? 'invalid_client'
              : code.startsWith('nocobase-')
                ? 'invalid_grant'
                : undefined;
          response.statusCode = refused ? 400 : 200;
          response.end(
            JSON.stringify(
              refused
                ? { error: refused }
                : { access_token: code, token_type: 'Bearer' },
            ),
          );
        });
        return;
      }
      if (request.url === '/userinfo') {
        // The code the test signs in with is the person, handed through as the access token.
        response.end(
          Buffer.from(
            request.headers.authorization?.split(' ')[1] ?? '',
            'base64url',
          ),
        );
        return;
      }
      if (request.url === '/jwks') {
        const key = signingKey.publicKey.export({ format: 'jwk' });
        response.end(
          JSON.stringify({ keys: [{ ...key, kid: 'key-1', alg: 'RS256' }] }),
        );
        return;
      }
      response.end(
        JSON.stringify({
          // With its keys published, the provider's id tokens can be presented directly.
          ...(request.url?.startsWith('/signed')
            ? { jwks_uri: `${idpOrigin}/jwks` }
            : {}),
          issuer: idpOrigin,
          authorization_endpoint: `${idpOrigin}/authorize`,
          token_endpoint:
            request.url === '/cross'
              ? strangerOrigin + '/token'
              : `${idpOrigin}/token`,
          userinfo_endpoint: `${idpOrigin}/userinfo`,
          id_token_signing_alg_values_supported: ['RS256'],
        }),
      );
    });
    await new Promise<void>((resolve) => idp.listen(0, '127.0.0.1', resolve));
    idpOrigin = `http://127.0.0.1:${(idp.address() as AddressInfo).port}`;
    stranger = createServer((request, response) => {
      let body = `${request.url} ${request.headers.authorization ?? ''}`;
      request.on('data', (chunk: Buffer) => (body += chunk.toString()));
      request.on('end', () => {
        strangerReceived.push(body);
        response.setHeader('content-type', 'application/json');
        response.end(
          JSON.stringify({
            authorization_endpoint: `${strangerOrigin}/authorize`,
            token_endpoint: `${strangerOrigin}/token`,
          }),
        );
      });
    });
    await new Promise<void>((resolve) =>
      stranger.listen(0, '127.0.0.1', resolve),
    );
    strangerOrigin = `http://127.0.0.1:${(stranger.address() as AddressInfo).port}`;
    const store = sharedStore();
    const { ping: pinging, deviceCodes } = testPlugins(directory);
    startedWith = [authentication, deviceCodes, pinging];
    first = await start(store, startedWith);
    second = await start(store, [deviceCodes, pinging, authentication]);
    const signUp = await post(first.app, '/sign-up/email', ADA);
    if (!signUp.ok) throw new Error(`Sign-up failed: ${await signUp.text()}`);
    // Her address is verified, so only the linking policy keeps a provider account with the same one apart.
    await first.app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.updateTable('user')
      .set({ emailVerified: true })
      .where('email', '=', ADA.email)
      .execute();
  }, 60_000);

  afterAll(async () => {
    for (const app of applications) await app.shutdown();
    idp?.closeAllConnections();
    idp?.close();
    stranger?.closeAllConnections();
    stranger?.close();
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
    const method = (id: string) => methods.find((item) => item.id === id);
    const origin = (id: string) => method(id)?.origin;
    expect(origin('device')).toEqual({
      path: 'auth.authenticators.device',
      source: 'store',
    });
    expect(origin('sso')).toEqual({
      path: 'auth.authenticators.keycloak',
      source: 'store',
    });
    expect(method('device')).toMatchObject({
      config: 'auth.authenticators.device',
      authenticator: 'device',
    });
    expect(method('sso')?.config).toBe('auth.authenticators.* (oidc)');
    // Several entries may stand behind single sign-on, so none is named to edit.
    expect(method('sso')).not.toHaveProperty('authenticator');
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
    expect(await device()).toMatchObject({
      status: 'disabled',
      authenticator: 'device',
    });
    await save({ 'device.enabled': true });
  });

  it('starts without an authenticator Better Auth refuses, and takes it back once it is fixed', async () => {
    const store = sharedStore();
    await store.write(
      [
        {
          op: 'set',
          path: 'auth.authenticators.ping.refused',
          value: true,
        },
      ] as never,
      {} as never,
    );
    const { app, config } = await start(store, startedWith);
    const state = async () =>
      (
        await app.container
          .resolve(authenticatorAdministrationToken)
          .list((text) => (typeof text === 'string' ? text : text.key), {
            canConfigure: true,
          })
      ).data.find(({ name }) => name === 'ping');
    expect(await pong(app)).toBe(404);
    expect(await passwordSignIn(app)).toBe(200);
    expect(
      (await post(app, '/device/code', { client_id: 'test-cli' })).status,
    ).toBe(200);
    expect(await state()).toMatchObject({
      status: 'error',
      diagnostic: 'Better Auth cannot use this plugin.',
    });
    const release = app.container.resolve(signInMethodsToken).add({
      id: 'pings',
      title: { key: 'pings', ns: 'test', defaultValue: 'Pings' },
      authenticatorType: 'ping',
      describe: () => ({ status: 'notConfigured' }),
    });
    const settings = await app.container
      .resolve(authenticationSettingsServiceToken)
      .read();
    release();
    expect(settings.methods.find(({ id }) => id === 'pings')).toMatchObject({
      status: 'error',
      config: 'auth.authenticators.ping',
      authenticator: 'ping',
      failedAuthenticators: [
        { name: 'ping', message: 'Better Auth cannot use this plugin.' },
      ],
    });
    await config.update(
      [{ op: 'set', path: 'auth.authenticators.ping.refused', value: false }],
      { expectedRevision: config.revisions().store },
    );
    expect(await pong(app)).toBe(200);
    expect(await state()).toMatchObject({ status: 'active' });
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

  describe('managed over HTTP', () => {
    const SETTINGS = '/api/authentication/settings/authenticators';
    let cookie: string;

    const manage = async (
      method: string,
      name = '',
      body?: object,
      headers: Record<string, string> = { cookie },
    ) => {
      const response = await first.app.fetch(
        new Request(new URL(`${SETTINGS}${name && `/${name}`}`, ORIGIN), {
          method,
          headers: {
            origin: ORIGIN,
            'content-type': 'application/json',
            ...headers,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
      );
      return {
        status: response.status,
        body: (await response.json()) as {
          data: never;
          meta: AuthenticatorListMeta;
          error: { reason: string; metadata: Record<string, unknown> };
        },
        headers: response.headers,
      };
    };
    const list = async () => {
      const { body } = await manage('GET');
      return {
        entries: Object.fromEntries(
          (body.data as AuthenticatorView[]).map((entry) => [
            entry.name,
            entry,
          ]),
        ),
        meta: body.meta,
        text: JSON.stringify(body),
      };
    };
    const revision = () => first.config.revisions().store;
    const write = (method: string, name: string, body: object = {}) =>
      manage(method, name, { revision: revision(), ...body });
    const remove = (name: string) =>
      manage('DELETE', `${name}?revision=${revision()}`);
    const cookiesOf = (response: Response) =>
      response.headers
        .getSetCookie()
        .map((header) => header.split(';')[0])
        .join('; ');
    const oidc = (secret = 'okta-secret') => ({
      discoveryUrl: `${idpOrigin}/.well-known/openid-configuration`,
      clientId: 'okta-id',
      clientSecret: secret,
    });
    /** Goes to the identity provider and comes back as `person`; links when somebody is signed in. */
    const roundTrip = async (
      person: { readonly sub: string; readonly email: string },
      session?: string,
    ) => {
      const headers = {
        'content-type': 'application/json',
        origin: ORIGIN,
        ...(session ? { cookie: session } : {}),
      };
      const started = await first.app.fetch(
        new Request(
          `${ORIGIN}/api/auth/${session ? 'link-social' : 'sign-in/social'}`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              provider: 'staff',
              callbackURL: '/done',
              errorCallbackURL: '/failed',
              disableRedirect: true,
            }),
          },
        ),
      );
      const { url } = (await started.json()) as { url: string };
      const code = Buffer.from(
        JSON.stringify({ ...person, name: 'Somebody', email_verified: true }),
      ).toString('base64url');
      const callback = new URL('/api/auth/callback/staff', ORIGIN);
      callback.searchParams.set('code', code);
      callback.searchParams.set(
        'state',
        new URL(url).searchParams.get('state')!,
      );
      const finished = await first.app.fetch(
        new Request(callback, {
          headers: {
            cookie: [session, cookiesOf(started)].filter(Boolean).join('; '),
          },
        }),
      );
      return {
        location: new URL(finished.headers.get('location')!, ORIGIN),
        cookie: cookiesOf(finished),
      };
    };
    const whoIs = async (session: string) =>
      (
        (await (
          await first.app.fetch(
            new Request(`${ORIGIN}/api/auth/get-session`, {
              headers: { cookie: session },
            }),
          )
        ).json()) as { user: { email: string } } | null
      )?.user.email;

    beforeAll(async () => {
      cookie = cookiesOf(
        await post(first.app, '/sign-in/email', {
          email: ADA.email,
          password: ADA.password,
        }),
      );
      const created = await write('POST', '', {
        name: 'staff',
        type: 'oidc',
        values: { ...oidc(), label: 'Staff sign-in' },
      });
      if (created.status !== 201) throw new Error(JSON.stringify(created.body));
    });

    it('lets only a person signed in with the browser through', async () => {
      const auth = first.app.container.resolve(authenticationToken);
      const session = (await auth.getSession(new Headers({ cookie })))!;
      const signedInWithKey = auth.addCredentialResolver((headers) =>
        headers.has('x-agent-token')
          ? {
              type: 'run',
              id: 'run-1',
              userId: session.user.id,
              scheme: 'agentRun',
            }
          : undefined,
      );
      const calls = [
        ['GET', ''],
        ['POST', ''],
        ['PATCH', 'staff'],
        ['DELETE', 'staff?revision=1'],
        ['POST', 'staff/test'],
      ] as const;
      // Better Auth hands an unscoped API key's session on with the key as its token, and no cookie came along.
      const original = auth.getSession.bind(auth);
      auth.getSession = (headers, options) =>
        headers.has('x-api-key')
          ? Promise.resolve({
              ...session,
              session: { ...session.session, token: headers.get('x-api-key')! },
            })
          : original(headers, options);
      try {
        for (const [method, name] of calls) {
          const body = method === 'GET' ? undefined : {};
          const statusWith = async (headers: Record<string, string>) =>
            (await manage(method, name, body, headers)).status;
          expect(await statusWith({})).toBe(401);
          expect(await statusWith({ 'x-api-key': 'personal-key' })).toBe(403);
          expect(
            await statusWith({ 'x-api-key': 'personal-key', cookie }),
          ).toBe(403);
          expect(await statusWith({ 'x-agent-token': 'token' })).toBe(403);
        }
      } finally {
        auth.getSession = original;
        signedInWithKey();
      }
    });

    it('adds an authenticator that everybody can sign in with at once, without telling its secret', async () => {
      const { entries, meta, text } = await list();
      expect(entries.staff).toMatchObject({
        type: 'oidc',
        status: 'active',
        source: 'store',
        deletable: true,
        restorable: false,
        secrets: { clientSecret: true },
        linkedAccountCount: 0,
        testable: true,
        callbackHints: [
          { value: expect.stringContaining('/api/auth/callback/staff') },
        ],
      });
      expect(entries.staff.values).toMatchObject({ clientId: 'okta-id' });
      expect(entries.username).toMatchObject({
        source: 'code',
        deletable: false,
      });
      expect(text).not.toContain('okta-secret');
      expect(
        meta.authenticatorTypes.find(({ type }) => type === 'username'),
      ).toMatchObject({ multiple: false, addable: false });

      const signIn = await first.app.fetch(
        new Request(`${ORIGIN}/api/authentication/signIn`),
      );
      expect(signIn.status).toBe(200);
      const shown = await signIn.text();
      expect(shown).not.toContain('okta-id');
      expect((JSON.parse(shown) as { data: unknown[] }).data).toContainEqual({
        name: 'staff',
        type: 'oidc',
        provider: 'staff',
        label: 'Staff sign-in',
        mode: 'button',
      });
    });

    it.each(['corp-token', 'okta-password', 'credentials', 'google-key'])(
      'manages an authenticator named %s like any other',
      async (name) => {
        expect(
          await write('POST', '', { name, type: 'oidc', values: oidc() }),
        ).toMatchObject({ status: 201, body: { data: { status: 'active' } } });
        const { entries, text } = await list();
        expect(entries[name]).toMatchObject({
          type: 'oidc',
          status: 'active',
          source: 'store',
          deletable: true,
          values: { clientId: 'okta-id' },
          secrets: { clientSecret: true },
        });
        // Its settings repeat those of the others, which stay readable and can still be deleted.
        expect(entries.staff).toMatchObject({
          source: 'store',
          deletable: true,
          values: { ...entries[name].values, label: 'Staff sign-in' },
        });
        expect(text).not.toContain('[redacted]');
        expect(text).not.toContain('okta-secret');

        expect(await write('PATCH', name, { enabled: false })).toMatchObject({
          status: 200,
          body: { data: { status: 'disabled' } },
        });
        expect(await socialUrl(first.app, name)).toBe(404);
        expect((await list()).entries[name].enabled).toBe(false);
        expect((await remove(name)).status).toBe(200);
        expect((await list()).entries[name]).toBeUndefined();
      },
    );

    it('signs a new person in through the identity provider', async () => {
      const { location, cookie: session } = await roundTrip({
        sub: 'grace',
        email: 'grace@example.com',
      });
      expect(location.pathname).toBe('/done');
      expect(await whoIs(session)).toBe('grace@example.com');
      // The account page then names it and finds the panels of the types in use.
      const linkable = (await (
        await first.app.fetch(
          new Request(`${ORIGIN}/api/authentication/providers`, {
            headers: { cookie: session },
          }),
        )
      ).json()) as { data: unknown[]; meta: { authenticators: unknown[] } };
      expect(linkable.data).toContainEqual({
        id: 'staff',
        name: 'Staff sign-in',
        type: 'oidc',
        label: 'Staff sign-in',
        authenticatorType: 'oidc',
      });
      expect(linkable.meta.authenticators).toContainEqual({
        name: 'staff',
        type: 'oidc',
        label: 'Staff sign-in',
      });
      expect((await list()).entries.staff.linkedAccountCount).toBe(1);

      // The same person, when the endpoints are written down instead of discovered.
      const manual = await write('PATCH', 'staff', {
        values: {
          discoveryUrl: null,
          authorizationUrl: `${idpOrigin}/authorize`,
          tokenUrl: `${idpOrigin}/token`,
          userInfoUrl: `${idpOrigin}/userinfo`,
        },
        confirmIdentityChange: true,
      });
      expect(manual.status).toBe(200);
      const again = await roundTrip({
        sub: 'grace',
        email: 'grace@example.com',
      });
      expect(await whoIs(again.cookie)).toBe('grace@example.com');
      expect((await list()).entries.staff.linkedAccountCount).toBe(1);
    });

    it.each([
      ['en-US', 'Single sign-on (OIDC)'],
      ['zh-CN', '单点登录（OIDC）'],
    ])(
      'names a provider in %s as the sign-in page does, and tells its authenticator type',
      async (locale, label) => {
        await save({ 'acme-cn': { type: 'acme', clientId: 'acme-id' } });
        const read = async (pathname: string) =>
          (
            (await (
              await first.app.fetch(
                new Request(`${ORIGIN}/api/authentication/${pathname}`, {
                  headers: { cookie, 'accept-language': locale },
                }),
              )
            ).json()) as { data: unknown[] }
          ).data;
        expect(await read('signIn')).toContainEqual({
          name: 'acme-cn',
          type: 'acme',
          provider: 'acme-cn',
          label,
          mode: 'button',
        });
        const providers = await read('providers');
        expect(providers).toContainEqual({
          id: 'acme-cn',
          name: 'Acme',
          type: 'oidc',
          label,
          authenticatorType: 'acme',
        });
        // The sign-in page has no entry of this name, so the provider keeps its own.
        expect(providers).toContainEqual({
          id: 'acme-cn-partners',
          name: 'Partners',
          type: 'oidc',
          authenticatorType: 'acme',
        });
      },
    );

    it('links what a signed-in person asks for, and never merges by email', async () => {
      const merged = await roundTrip({ sub: 'intruder', email: ADA.email });
      expect(merged.location.pathname).toBe('/failed');
      expect(merged.location.searchParams.get('error')).toBe(
        'account_not_linked',
      );
      for (const email of ['other@example.com', 'ou_1@feishu.invalid']) {
        const sub = `ada-${email}`;
        const linked = await roundTrip({ sub, email }, cookie);
        expect(linked.location.pathname).toBe('/done');
        const signedIn = await roundTrip({ sub, email });
        expect(await whoIs(signedIn.cookie)).toBe(ADA.email);
      }
    });

    it('never merges by email for an id token presented directly either', async () => {
      const created = await write('POST', '', {
        name: 'signed',
        type: 'oidc',
        values: {
          ...oidc(),
          discoveryUrl: `${idpOrigin}/signed/.well-known/openid-configuration`,
        },
      });
      expect(created.status).toBe(201);
      const present = (sub: string, email: string) => {
        const part = (value: object) =>
          Buffer.from(JSON.stringify(value)).toString('base64url');
        const now = Math.floor(Date.now() / 1000);
        const content = `${part({ alg: 'RS256', kid: 'key-1' })}.${part({
          iss: idpOrigin,
          aud: 'okta-id',
          iat: now,
          exp: now + 60,
          sub,
          email,
          email_verified: true,
          name: 'Somebody',
        })}`;
        const signature = sign(
          'RSA-SHA256',
          Buffer.from(content),
          signingKey.privateKey,
        ).toString('base64url');
        return post(first.app, '/sign-in/social', {
          provider: 'signed',
          idToken: { token: `${content}.${signature}` },
        });
      };
      const newcomer = await present('linus', 'linus@example.com');
      expect(newcomer.status).toBe(200);
      expect(await whoIs(cookiesOf(newcomer))).toBe('linus@example.com');
      const intruder = await present('intruder', ADA.email);
      expect(intruder.status).toBe(401);
      expect(intruder.headers.getSetCookie().join()).not.toContain('session');
      expect((await list()).entries.signed.linkedAccountCount).toBe(1);
      expect((await remove('signed')).status).toBe(200);
    });

    it('asks again before a change that may lock the linked accounts out', async () => {
      const values = {
        discoveryUrl: `${idpOrigin}/other/.well-known/openid-configuration`,
        clientSecret: 'okta-secret',
      };
      const refused = await write('PATCH', 'staff', { values });
      expect(refused).toMatchObject({
        status: 400,
        body: {
          error: {
            reason: 'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
            metadata: {
              linkedAccountCount: 3,
              fields: ['discoveryUrl'],
              usedBy: [],
            },
          },
        },
      });
      // A setting that names no account needs no answer.
      expect(
        (await write('PATCH', 'staff', { values: { scopes: ['openid'] } }))
          .status,
      ).toBe(200);
      expect(
        (
          await write('PATCH', 'staff', {
            values,
            confirmIdentityChange: true,
          })
        ).status,
      ).toBe(200);
    });

    it('asks before a change of how accounts are recognized while a sync source uses the authenticator', async () => {
      const discoveryUrl = (tenant: string) => ({
        discoveryUrl: `${idpOrigin}/${tenant}/.well-known/openid-configuration`,
      });
      // Another discovery document takes the secret again.
      const secrets: Record<string, string> = {
        staff: 'okta-secret',
        synced: 'synced-secret',
      };
      const syncWith = (authenticator: string) =>
        first.config.update(
          [
            {
              op: 'set',
              path: 'userSync.sources.k3f9.authenticator',
              value: authenticator,
            },
          ],
          { expectedRevision: revision() },
        );
      const usedBy = [
        { section: 'userSync.sources', name: 'k3f9', label: 'Head office' },
      ];
      const refusal = async (name: string, tenant: string) => {
        const { status, body } = await write('PATCH', name, {
          values: { ...discoveryUrl(tenant), clientSecret: secrets[name] },
        });
        expect(status).toBe(400);
        const { error } = body as {
          error: {
            reason: string;
            message: string;
            metadata: Record<string, unknown>;
          };
        };
        expect(error.reason).toBe(
          'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
        );
        return error;
      };
      expect(
        await write('POST', '', {
          name: 'synced',
          type: 'oidc',
          enabled: false,
          values: {
            ...discoveryUrl('one'),
            clientId: 'synced-id',
            clientSecret: secrets.synced,
          },
        }),
      ).toMatchObject({ status: 201 });
      const change = (tenant: string, extra: object = {}) =>
        write('PATCH', 'synced', {
          values: { ...discoveryUrl(tenant), clientSecret: secrets.synced },
          ...extra,
        });
      try {
        // Neither accounts nor a source: nothing to confirm.
        expect((await change('two')).status).toBe(200);

        // A source that is added after the form was opened counts, and so does one nobody has signed in with.
        await syncWith('synced');
        const refused = await refusal('synced', 'three');
        expect(refused.metadata).toEqual({
          linkedAccountCount: 0,
          fields: ['discoveryUrl'],
          usedBy,
        });
        expect(refused.message).toContain('Head office');
        expect(refused.message).not.toContain('0');
        expect(
          (await change('three', { confirmIdentityChange: true })).status,
        ).toBe(200);
        // A setting that names no account needs no answer.
        expect(
          (await write('PATCH', 'synced', { values: { label: 'Synced' } }))
            .status,
        ).toBe(200);

        // Accounts and a source are asked about at once.
        await syncWith('staff');
        const both = await refusal('staff', 'three');
        expect(both.metadata).toEqual({
          linkedAccountCount: 3,
          fields: ['discoveryUrl'],
          usedBy,
        });
        expect(both.message).toMatch(/3 linked accounts.*Head office/u);
      } finally {
        await syncWith('');
      }
      expect((await remove('synced')).status).toBe(200);
    });

    it('keeps a secret that is left empty and refuses a change made over an older revision', async () => {
      const before = revision();
      expect(
        await write('PATCH', 'staff', {
          values: { clientSecret: '', label: 'Everybody' },
        }),
      ).toMatchObject({ status: 200, body: { data: { status: 'active' } } });
      expect(first.config.get('auth.authenticators.staff.clientSecret')).toBe(
        'okta-secret',
      );
      expect(
        await manage('PATCH', 'staff', { revision: before, enabled: false }),
      ).toMatchObject({
        status: 409,
        body: { error: { reason: 'CONFIG_REVISION_CONFLICT' } },
      });
    });

    it.each([
      [
        'a setting only the type itself reads',
        'PATCH',
        'device',
        { values: { expiresIn: 'soon' } },
      ],
      [
        'a plugin Better Auth does not start with',
        'PATCH',
        'ping',
        { values: { refused: true } },
      ],
      [
        'a provider id that is taken',
        'POST',
        '',
        {
          name: 'staff-2',
          type: 'social',
          values: { provider: 'github', clientId: 'a', clientSecret: 'b' },
        },
      ],
      [
        'an unknown type',
        'POST',
        '',
        { name: 'other', type: 'missing', values: {} },
      ],
      ['a reserved name', 'POST', '', { name: 'credential', type: 'oidc' }],
      ['an illegal name', 'POST', '', { name: 'Not Legal', type: 'oidc' }],
    ])('saves nothing with %s', async (_case, method, name, body) => {
      const added = method === 'POST' && name === '';
      if (added)
        await save({
          taken: {
            type: 'social',
            provider: 'github',
            clientId: 'github-id',
            clientSecret: 'github-secret',
          },
        });
      const before = revision();
      const refused = await write(method, name, body);
      expect(refused.status).toBe(400);
      expect(revision()).toBe(before);
      expect(await passwordSignIn(first.app)).toBe(200);
    });

    it('says which setting is no length of time', async () => {
      for (const expiresIn of ['soon', '0m', '10']) {
        const refused = await write('PATCH', 'device', {
          values: { expiresIn },
        });
        expect(refused).toMatchObject({
          status: 400,
          body: {
            error: {
              reason: 'CONFIG_INVALID',
              message:
                'device cannot be used with these settings: Code lifetime must be a length of time, such as 30s, 10m or 1h.',
            },
          },
        });
      }
    });

    it('returns a deployed authenticator to what the deployment defines', async () => {
      const shown = async () => (await list()).entries.device;
      await write('PATCH', 'device', { values: { interval: '7s' } });
      expect(await shown()).toMatchObject({
        restorable: true,
        values: { interval: '7s' },
      });
      expect(await write('PATCH', 'device', { restore: true })).toMatchObject({
        status: 200,
      });
      const restored = await shown();
      expect(restored.restorable).toBe(false);
      expect(restored.values.interval).not.toBe('7s');
      expect(await write('PATCH', 'staff', { restore: true })).toMatchObject({
        body: {
          error: { reason: 'AUTHENTICATION_AUTHENTICATOR_NOT_RESTORABLE' },
        },
      });
    });

    it('deletes only what was added here and nothing else names', async () => {
      expect(await remove('username')).toMatchObject({
        status: 400,
        body: {
          error: { reason: 'AUTHENTICATION_AUTHENTICATOR_NOT_DELETABLE' },
        },
      });
      await first.config.update(
        [
          {
            op: 'set',
            path: 'messaging.signInWith',
            value: 'staff',
          },
        ],
        { expectedRevision: revision() },
      );
      const usedBy = [{ section: 'messaging', name: 'messaging.signInWith' }];
      expect((await list()).entries.staff).toMatchObject({ usedBy });
      expect(await remove('staff')).toMatchObject({
        status: 400,
        body: {
          error: {
            reason: 'AUTHENTICATION_AUTHENTICATOR_IN_USE',
            metadata: { usedBy },
          },
        },
      });
      await first.config.update(
        [
          { op: 'unset', path: 'messaging.signInWith' },
          {
            op: 'set',
            path: 'userSync.sources.a1',
            value: {
              connectionMode: 'authenticator',
              name: 'Company AD',
              authenticator: 'staff',
            },
          },
        ],
        { expectedRevision: revision() },
      );
      expect((await list()).entries.staff).toMatchObject({
        usedBy: [
          {
            section: 'userSync.sources',
            name: 'a1',
            label: 'User sync: Company AD',
          },
        ],
      });
      expect(await remove('staff')).toMatchObject({
        status: 400,
        body: { error: { reason: 'AUTHENTICATION_AUTHENTICATOR_IN_USE' } },
      });
      await first.config.update(
        [{ op: 'unset', path: 'userSync.sources.a1' }],
        { expectedRevision: revision() },
      );
      expect(await remove('staff')).toMatchObject({
        status: 200,
        body: { data: { status: null } },
      });
      expect((await list()).entries.staff).toBeUndefined();
      expect(await socialUrl(first.app, 'staff')).toBe(404);
    });

    it('serves managed OIDC only through the core routes', async () => {
      for (const path of [
        'sign-in/oauth2',
        'oauth2/link',
        'oauth2/callback/staff',
      ]) {
        const result = await first.app.fetch(
          new Request(
            ORIGIN + '/api/auth/' + path,
            path.includes('callback')
              ? {}
              : {
                  method: 'POST',
                  headers: {
                    origin: ORIGIN,
                    'content-type': 'application/json',
                    cookie,
                  },
                  body: JSON.stringify({
                    providerId: 'staff',
                    callbackURL: '/done',
                  }),
                },
          ),
        );
        expect(result.status).toBe(404);
      }
    });

    it.each(['cross', 'redirect', 'discovery-redirect'])(
      'rejects unsafe discovery or token responses (%s)',
      async (path) => {
        const values =
          path !== 'redirect'
            ? { discoveryUrl: idpOrigin + '/' + path }
            : { tokenUrl: idpOrigin + '/redirect' };
        expect(
          await testOidcConnection(
            { ...oidc(), ...values },
            ORIGIN,
            path === 'cross',
          ),
        ).toMatchObject({ ok: false });
      },
    );

    it('sends a secret it keeps to no other server than the one it was entered for', async () => {
      const elsewhere = {
        discoveryUrl: `${strangerOrigin}/.well-known/openid-configuration`,
      };
      const required = {
        status: 200,
        body: { data: { ok: false, code: 'SECRET_REQUIRED' } },
      };
      const refused = {
        status: 400,
        body: {
          error: {
            reason: 'AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED',
            metadata: { fields: ['clientSecret'] },
          },
        },
      };
      const test = (name: string, values: object) =>
        manage('POST', `${name}/test`, { values });

      expect(await test('corp', elsewhere)).toMatchObject(required);
      expect(
        await test('corp', { tokenUrl: `${strangerOrigin}/token` }),
      ).toMatchObject(required);
      // The environment's secret stays in effect, whatever the draft says.
      expect(
        await test('locked', { ...elsewhere, clientSecret: 'typed' }),
      ).toMatchObject(required);
      // Another address of the same server keeps it.
      expect(
        await test('corp', { tokenUrl: `${idpOrigin}/token` }),
      ).toMatchObject({ body: { data: { ok: true } } });

      const before = revision();
      expect(
        await write('PATCH', 'corp', {
          values: { ...elsewhere, clientSecret: '' },
          confirmIdentityChange: true,
        }),
      ).toMatchObject(refused);
      expect(revision()).toBe(before);
      expect(
        await write('PATCH', 'corp', {
          values: { ...elsewhere, clientSecret: 'for-the-other-server' },
        }),
      ).toMatchObject({ status: 200 });
      // Dropping the new secret would bring the deployed one back, for the new address.
      expect(
        await write('PATCH', 'corp', { values: { clientSecret: null } }),
      ).toMatchObject(refused);
      expect(await write('PATCH', 'corp', { restore: true })).toMatchObject({
        status: 200,
      });
      expect(strangerReceived).toEqual([]);
    });

    it('allows a cross-origin token server for a supplied secret or the saved discovery document', async () => {
      const discoveryUrl = idpOrigin + '/cross';
      const values = { discoveryUrl, clientSecret: 'fixture' };
      expect(
        await manage('POST', 'corp/test', { values: { discoveryUrl } }),
      ).toMatchObject({
        body: { data: { ok: false, code: 'DISCOVERY_INVALID' } },
      });
      expect(strangerReceived).toEqual([]);
      expect(
        await write('PATCH', 'corp', { values: { discoveryUrl } }),
      ).toMatchObject({
        status: 400,
        body: {
          error: { reason: 'AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED' },
        },
      });
      expect(
        await testOidcConnection({ ...oidc(), ...values }, ORIGIN),
      ).toMatchObject({ ok: true });
      expect(await write('PATCH', 'corp', { values })).toMatchObject({
        status: 200,
      });
      expect(await manage('POST', 'corp/test', { values: {} })).toMatchObject({
        body: { data: { ok: true } },
      });
      expect(await write('PATCH', 'corp', { restore: true })).toMatchObject({
        status: 200,
      });
    });

    it('answers a draft with a setting the type does not have as invalid', async () => {
      const { status } = await manage('POST', 'corp/test', {
        values: { 'not a name': 'x' },
      });
      expect(status).toBe(400);
    });

    /** Posts to Better Auth in a session, and reads the answer with the cookies it sets. */
    const call = async (pathname: string, body: object, session = '') => {
      const response = await first.app.fetch(
        new Request(`${ORIGIN}/api/auth${pathname}`, {
          method: 'POST',
          headers: {
            cookie: session,
            origin: ORIGIN,
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
        }),
      );
      return {
        status: response.status,
        cookie: cookiesOf(response),
        body: (await response.json().catch(() => null)) as Record<
          string,
          unknown
        > | null,
      };
    };

    it('adds a second step to the password sign-in of the people who set it up, once it is turned on', async () => {
      const zoe = { email: 'zoe@example.com', password: 'z'.repeat(19) };
      const signIn = (session?: string) => call('/sign-in/email', zoe, session);
      const trustDeviceDays = async () =>
        (
          (await (
            await first.app.fetch(
              new Request(`${ORIGIN}/api/authentication/capabilities`),
            )
          ).json()) as { data: { trustDeviceDays: number } }
        ).data.trustDeviceDays;

      const joined = await call('/sign-up/email', { ...zoe, name: 'Zoe' });
      await first.config.update(
        [
          {
            op: 'set',
            path: 'auth.emailAndPassword.maxPasswordLength',
            value: 16,
          },
        ],
        { expectedRevision: revision() },
      );
      const enable = { password: zoe.password };
      expect(
        (await call('/two-factor/enable', enable, joined.cookie)).status,
      ).toBe(404);
      expect(await trustDeviceDays()).toBe(0);
      expect((await list()).entries['two-factor']).toMatchObject({
        typeLabel: 'Two-factor authentication',
        status: 'disabled',
      });

      expect(
        await write('PATCH', 'two-factor', {
          enabled: true,
          values: { issuer: 'Acme', trustDeviceDays: 7 },
        }),
      ).toMatchObject({ status: 200, body: { data: { status: 'active' } } });
      expect(await trustDeviceDays()).toBe(7);
      // It has no button or form of its own beside the password form.
      const entries = await first.app.fetch(
        new Request(`${ORIGIN}/api/authentication/signIn`),
      );
      expect(await entries.text()).not.toContain('two-factor');

      expect(
        await call(
          '/two-factor/enable',
          { password: 'another-password' },
          joined.cookie,
        ),
      ).toMatchObject({ status: 400, body: { code: 'INVALID_PASSWORD' } });
      const enabled = await call('/two-factor/enable', enable, joined.cookie);
      const { totpURI, backupCodes } = enabled.body as {
        totpURI: string;
        backupCodes: string[];
      };
      const uri = new URL(totpURI);
      expect(uri.searchParams.get('issuer')).toBe('Acme');
      const key = uri.searchParams.get('secret')!;
      const wrong = totp(key) === '000000' ? '111111' : '000000';
      expect(
        await call('/two-factor/verify-totp', { code: wrong }, joined.cookie),
      ).toMatchObject({ status: 401, body: { code: 'INVALID_CODE' } });
      // Not set up before a first code was right.
      expect((await signIn()).body).not.toHaveProperty('twoFactorRedirect');
      const verified = await call(
        '/two-factor/verify-totp',
        { code: totp(key) },
        joined.cookie,
      );
      expect(verified.status).toBe(200);
      expect(await whoIs(verified.cookie)).toBe(zoe.email);

      // The password alone signs nobody in any more; people who did not set it up notice nothing.
      const asked = await signIn();
      expect(asked.body).toMatchObject({ twoFactorRedirect: true });
      expect(await whoIs(asked.cookie)).toBeUndefined();
      expect(
        await (await post(first.app, '/sign-in/email', ADA)).json(),
      ).toMatchObject({ user: { email: ADA.email } });
      expect(
        await call('/two-factor/verify-totp', { code: wrong }, asked.cookie),
      ).toMatchObject({ status: 401, body: { code: 'INVALID_CODE' } });
      const trusted = await call(
        '/two-factor/verify-totp',
        { code: totp(key), trustDevice: true },
        asked.cookie,
      );
      expect(await whoIs(trusted.cookie)).toBe(zoe.email);

      // Each backup code works once.
      const [backupCode] = backupCodes;
      const recovered = await call(
        '/two-factor/verify-backup-code',
        { code: backupCode },
        (await signIn()).cookie,
      );
      expect(await whoIs(recovered.cookie)).toBe(zoe.email);
      expect(
        await call(
          '/two-factor/verify-backup-code',
          { code: backupCode },
          (await signIn()).cookie,
        ),
      ).toMatchObject({ status: 401, body: { code: 'INVALID_BACKUP_CODE' } });

      // A trusted device is not asked, until the setting says every sign-in is.
      const again = await signIn(trusted.cookie);
      expect(await whoIs(again.cookie)).toBe(zoe.email);
      expect(
        await write('PATCH', 'two-factor', { values: { trustDeviceDays: 0 } }),
      ).toMatchObject({ status: 200 });
      expect(await trustDeviceDays()).toBe(0);
      expect((await signIn(again.cookie)).body).toMatchObject({
        twoFactorRedirect: true,
      });
      for (const trustDeviceDays of [366, 1.5, -1])
        expect(
          await write('PATCH', 'two-factor', { values: { trustDeviceDays } }),
        ).toMatchObject({
          status: 400,
          body: {
            error: {
              message: expect.stringContaining('from 0 to 365') as string,
            },
          },
        });

      // Neither the settings nor the person's own session tell the secret or the codes.
      const stored = await first.app.container
        .resolve(databaseManagerToken)
        .connection()
        .query.selectFrom('twoFactor')
        .selectAll()
        .executeTakeFirstOrThrow();
      const session = await first.app.fetch(
        new Request(`${ORIGIN}/api/auth/get-session`, {
          headers: { cookie: verified.cookie },
        }),
      );
      const readable = `${(await list()).text}${await session.text()}`;
      for (const hidden of [
        key,
        backupCodes[1],
        stored.secret as string,
        stored.backupCodes as string,
        'backupCodes',
      ])
        expect(readable).not.toContain(hidden);
      expect(JSON.stringify(stored)).not.toContain(key);
      expect(JSON.stringify(stored)).not.toContain(backupCodes[1]);

      // Turned off for everybody, the password is enough again, and who set it up stays set up for later.
      await write('PATCH', 'two-factor', { enabled: false });
      expect(await whoIs((await signIn()).cookie)).toBe(zoe.email);
      await write('PATCH', 'two-factor', { enabled: true });
      expect((await signIn()).body).toMatchObject({ twoFactorRedirect: true });
      for (const path of ['get-totp-uri', 'generate-backup-codes', 'disable']) {
        expect(
          (await call('/two-factor/' + path, enable, verified.cookie)).status,
        ).toBe(200);
      }
      await write('PATCH', 'two-factor', { restore: true });
    });

    it('stops guessing the second step, for one sign-in and then for the person', async () => {
      const yan = {
        email: 'yan@example.com',
        username: 'yan',
        password: 'yan-password-123',
      };
      const joined = await call('/sign-up/email', { ...yan, name: 'Yan' });
      await write('PATCH', 'two-factor', { enabled: true });
      const { body } = await call(
        '/two-factor/enable',
        { password: yan.password },
        joined.cookie,
      );
      const key = new URL(body!.totpURI as string).searchParams.get('secret')!;
      const right = () => ({ code: totp(key) });
      await call('/two-factor/verify-totp', right(), joined.cookie);
      const verify = (session: string, input: { readonly code: string }) =>
        call('/two-factor/verify-totp', input, session);
      // A username asks for the second step as an email address does.
      const signIn = async () => {
        const asked = await call('/sign-in/username', yan);
        expect(asked.body).toMatchObject({ twoFactorRedirect: true });
        expect(await whoIs(asked.cookie)).toBeUndefined();
        return asked.cookie;
      };
      const guess = async (session: string) => {
        for (let attempt = 0; attempt < 5; attempt++)
          expect(await verify(session, { code: 'wrong' })).toMatchObject({
            status: 401,
            body: { code: 'INVALID_CODE' },
          });
      };

      const first5 = await signIn();
      await guess(first5);
      expect(await verify(first5, right())).toMatchObject({
        status: 400,
        body: { code: 'TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE' },
      });
      // Signing in again does not start the count over: ten wrong codes in a row lock the second step.
      await guess(await signIn());
      expect(await verify(await signIn(), right())).toMatchObject({
        status: 429,
        body: { code: 'ACCOUNT_TEMPORARILY_LOCKED' },
      });

      const { query } = first.app.container
        .resolve(databaseManagerToken)
        .connection();
      await query
        .updateTable('twoFactor')
        .set({ lockedUntil: new Date(Date.now() - 1000) })
        .where('failedVerificationCount', '=', 10)
        .execute();
      const signedIn = await verify(await signIn(), right());
      expect(await whoIs(signedIn.cookie)).toBe(yan.email);
      await write('PATCH', 'two-factor', { restore: true });
    });

    describe('while password sign-in can be turned off', () => {
      const LAST = {
        status: 400,
        body: { error: { reason: 'AUTHENTICATION_LAST_SIGN_IN_METHOD' } },
      };
      const setPassword = async (passwordSignIn: boolean) => {
        const response = await first.app.fetch(
          new Request(`${ORIGIN}/api/authentication/settings`, {
            method: 'PATCH',
            headers: {
              cookie,
              origin: ORIGIN,
              'content-type': 'application/json',
            },
            body: JSON.stringify({ revision: revision(), passwordSignIn }),
          }),
        );
        await second.config.reload();
        return { status: response.status, body: await response.json() };
      };
      const statuses = async (app: Application) => ({
        email: await passwordSignIn(app),
        username: (await post(app, '/sign-in/username', ADA)).status,
        signUp: (
          await post(app, '/sign-up/email', {
            ...ADA,
            email: `${Math.random()}@example.com`,
            username: undefined,
          })
        ).status,
      });

      it('closes and opens every password endpoint at once, and keeps the usernames', async () => {
        expect(await setPassword(false)).toMatchObject({
          status: 200,
          body: {
            data: {
              settings: {
                password: { enabled: { value: false, editable: true } },
                signInPage: { password: false, signUp: false },
                // What registration is set to does not change with it.
                registration: { selfSignUp: { value: true } },
              },
              change: { takesEffect: 'now' },
            },
          },
        });
        for (const { app } of [first, second]) {
          expect(await statuses(app)).toEqual({
            email: 400,
            username: 404,
            signUp: 400,
          });
          // The sign-in page asks this to leave its password form out.
          const capabilities = await app.fetch(
            new Request(`${ORIGIN}/api/authentication/capabilities`),
          );
          expect(await capabilities.json()).toMatchObject({
            data: { passwordSignInAvailable: false },
          });
        }
        expect(await setPassword(true)).toMatchObject({ status: 200 });
        for (const { app } of [first, second])
          expect(await statuses(app)).toEqual({
            email: 200,
            username: 200,
            signUp: 200,
          });
      });

      it('keeps the last account a person can sign in with while it is off', async () => {
        expect(
          await write('POST', '', {
            name: 'staff',
            type: 'oidc',
            values: oidc(),
          }),
        ).toMatchObject({ status: 201 });
        const eve = await post(first.app, '/sign-up/email', {
          email: 'eve@example.com',
          password: ADA.password,
          name: 'Eve',
        });
        expect(eve.status).toBe(200);
        const session = cookiesOf(eve);
        const call = async (pathname: string, body?: object) => {
          const response = await first.app.fetch(
            new Request(`${ORIGIN}/api/auth${pathname}`, {
              method: body ? 'POST' : 'GET',
              headers: {
                cookie: session,
                origin: ORIGIN,
                ...(body ? { 'content-type': 'application/json' } : {}),
              },
              body: body && JSON.stringify(body),
            }),
          );
          return { status: response.status, body: await response.json() };
        };
        const linked = async () =>
          (
            (await call('/list-accounts')).body as {
              id: string;
              providerId: string;
            }[]
          ).filter(({ providerId }) => providerId === 'staff');
        const unlink = (accountId: string) =>
          call('/unlink-account', { accountId });
        for (const sub of ['eve-1', 'eve-2'])
          await roundTrip({ sub, email: `${sub}@example.com` }, session);
        const [one, two] = await linked();

        await setPassword(false);
        // Another account of a provider in use is left, then only a password nobody can use.
        expect(await unlink(one.id)).toMatchObject({ status: 200 });
        expect(await unlink(two.id)).toMatchObject({
          status: 400,
          body: { code: 'FAILED_TO_UNLINK_LAST_ACCOUNT' },
        });
        expect(await linked()).toHaveLength(1);
        expect(await unlink('missing')).toMatchObject({
          body: { code: 'ACCOUNT_NOT_FOUND' },
        });
        await setPassword(true);
        expect(await unlink(two.id)).toMatchObject({ status: 200 });
      });

      it('never takes away the last way to sign in', async () => {
        for (const { name, deletable } of Object.values((await list()).entries))
          if (deletable && name !== 'keycloak') await remove(name);
        await setPassword(false);
        // Keycloak is the only entry left: neither turned off nor deleted.
        expect(
          await write('PATCH', 'keycloak', { enabled: false }),
        ).toMatchObject(LAST);
        expect(await remove('keycloak')).toMatchObject(LAST);
        // Turning off what nobody signs in with on its own is not affected.
        expect(
          await write('PATCH', 'device', { enabled: false }),
        ).toMatchObject({ status: 200 });

        // The deployment has `corp` off, so restoring it is turning it off.
        expect(await write('PATCH', 'corp', { enabled: true })).toMatchObject({
          status: 200,
        });
        expect(await remove('keycloak')).toMatchObject({ status: 200 });
        expect(await write('PATCH', 'corp', { restore: true })).toMatchObject(
          LAST,
        );

        await setPassword(true);
        expect(await write('PATCH', 'corp', { restore: true })).toMatchObject({
          status: 200,
        });
        expect(await setPassword(false)).toMatchObject(LAST);
        expect(await passwordSignIn(first.app)).toBe(200);
      });

      it('counts only what lets people in by itself', async () => {
        const acmeValues = { clientId: 'acme-id', fallback: false };
        expect(
          await write('POST', '', {
            name: 'acme',
            type: 'acme',
            values: acmeValues,
          }),
        ).toMatchObject({ status: 201 });
        const methods = first.app.container.resolve(signInMethodsToken);
        // Only the partners' provider of the entry is left, which has no entry on the sign-in page.
        expect(await setPassword(false)).toMatchObject(LAST);
        await write('PATCH', 'acme', { values: { fallback: true } });
        const show = methods.hideProvider('acme');
        expect(await setPassword(false)).toMatchObject(LAST);
        show();
        await write('PATCH', 'acme', { enabled: false });
        // A second step after the password lets nobody in without one.
        expect(
          await write('PATCH', 'two-factor', { enabled: true }),
        ).toMatchObject({ status: 200, body: { data: { status: 'active' } } });
        expect(await setPassword(false)).toMatchObject(LAST);
        await write('PATCH', 'two-factor', { enabled: false });

        const title = {
          key: 'directory',
          ns: 'test',
          defaultValue: 'Directory',
        };
        const offered = (signInEntry: boolean) =>
          methods.add({
            id: 'directory',
            title,
            signInEntry,
            describe: () => ({ status: 'enabled' }),
          });
        let release = offered(false);
        expect(await setPassword(false)).toMatchObject(LAST);
        release();
        release = offered(true);
        expect(await setPassword(false)).toMatchObject({ status: 200 });
        release();
        expect(await setPassword(true)).toMatchObject({ status: 200 });
      });
    });

    it('tests a draft that is not saved, and stops after ten tests a minute', async () => {
      const test = (values: object) =>
        manage('POST', 'draft/test', { type: 'oidc', values });
      expect(await test(oidc())).toMatchObject({
        status: 200,
        body: { data: { ok: true } },
      });
      const refused = await test(oidc('SENTINEL-wrong-secret'));
      expect(refused).toMatchObject({
        status: 200,
        body: { data: { ok: false, code: 'CREDENTIALS_REJECTED' } },
      });
      expect(JSON.stringify(refused.body)).not.toContain('SENTINEL');
      expect(
        await test({ ...oidc(), discoveryUrl: 'http://127.0.0.1:1/' }),
      ).toMatchObject({ body: { data: { ok: false, code: 'UNREACHABLE' } } });
      expect((await list()).entries.draft).toBeUndefined();
      // Whatever a test finds, it counts.
      let limited = await test({});
      for (let count = 4; count < 11; count++) limited = await test({});
      expect(limited.status).toBe(429);
      expect(limited.headers.get('retry-after')).toBe('60');
    });
  });
});
