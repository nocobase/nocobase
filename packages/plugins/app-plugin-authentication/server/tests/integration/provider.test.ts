import { describe, expect, it, vi } from 'vitest';

import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { type Caching } from '@nocobase/caching';
import { cachingToken } from '@nocobase/app-server/caching';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  AppConfig,
  createAppPaths,
  defaultAppConfigs,
} from '@nocobase/app-server/config';
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { realtimePrincipalResolverToken } from '@nocobase/app-server/realtime';
import { Hono } from 'hono';
import { APIError } from 'better-auth';

const authHandler = vi.hoisted(() =>
  vi.fn((request: Request) => Promise.resolve(new Response(request.url))),
);
const getSession = vi.hoisted(() => vi.fn());
const createAuthentication = vi.hoisted(() =>
  vi.fn(() => ({ handler: authHandler, getSession })),
);

vi.mock('../../auth.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../auth.js')>();
  return { ...actual, createAuthentication };
});

import {
  AuthenticationProvider,
  createCookiePrefix,
  redactLogDetails,
  resolvePublicPath,
  toPublicRequest,
} from '../../providers/authentication.js';
import { defineAuthConfig } from '../../config.js';
import { authenticationToken } from '../../tokens.js';

describe('authentication provider', () => {
  it.each([
    { autoSignIn: false, expected: 1 },
    { autoSignIn: true, expected: 0 },
    { autoSignIn: false, disableSignUp: true, expected: 0 },
    { autoSignIn: false, enabled: false, expected: 0 },
    { autoSignIn: false, requireEmailVerification: true, expected: 0 },
    { autoSignIn: false, onExistingUserSignUp: async () => {}, expected: 0 },
  ])(
    'logs actionable registration guidance at startup: %j',
    async ({ expected, ...emailAndPassword }) => {
      const warn = vi.fn();
      const provider = Object.assign(
        Object.create(AuthenticationProvider.prototype),
        {
          app: {
            config: {
              get: (path: string) =>
                path === 'auth' ? { emailAndPassword } : undefined,
            },
            container: {
              has: (token: unknown) => token === loggingToken,
              resolve: () => ({ getLogger: () => ({ warn }) }),
            },
          },
        },
      ) as AuthenticationProvider;
      await provider.boot();
      expect(warn).toHaveBeenCalledTimes(expected);
      if (expected)
        expect(warn).toHaveBeenCalledWith(
          expect.objectContaining({
            configKey: 'auth.emailAndPassword.autoSignIn',
            fix: expect.stringContaining('server/config/auth.ts or config.yml'),
          }),
          expect.stringContaining('without creating an account'),
        );
    },
  );

  it('closes its sender while Auth is still completing and observes both failures', async () => {
    const releaseAccountTemplates = vi.fn();
    const authClose = Promise.withResolvers<void>();
    const authFailure = new Error('Auth close failed.');
    const senderFailure = new Error('Sender close failed.');
    const auth = { close: vi.fn(() => authClose.promise) };
    const sender = {
      close: vi.fn(() => {
        throw senderFailure;
      }),
    };
    const provider = Object.assign(
      Object.create(AuthenticationProvider.prototype),
      {
        app: {
          container: {
            resolveIfCreated: vi.fn(() => auth),
          },
        },
        liveSender: sender,
        releaseAccountTemplates,
      },
    ) as AuthenticationProvider;

    const shutdown = provider.shutdown();
    expect(provider.shutdown()).toBe(shutdown);
    expect(auth.close).toHaveBeenCalledOnce();
    expect(sender.close).toHaveBeenCalledOnce();
    let settled = false;
    const observed = shutdown.catch((error: unknown) => {
      settled = true;
      return error;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    expect(releaseAccountTemplates).not.toHaveBeenCalled();

    authClose.reject(authFailure);
    const error = await observed;
    expect(releaseAccountTemplates).toHaveBeenCalledOnce();
    expect(error).toBeInstanceOf(AggregateError);
    expect((error as AggregateError).message).toBe(
      'Authentication provider shutdown failed.',
    );
    expect((error as AggregateError).errors).toEqual([
      authFailure,
      senderFailure,
    ]);
  });

  it('registers authentication with the application runtime and dependencies', async () => {
    const connection = { kind: 'connection' };
    const database = {
      connection: vi.fn(() => connection),
    } as unknown as DatabaseManager;
    const caching = {
      getCache: vi.fn(() => ({
        get: vi.fn(),
        set: vi.fn(),
        delete: vi.fn(),
        take: vi.fn(),
      })),
      getCounter: vi.fn(() => ({ increment: vi.fn() })),
      describe: vi.fn(() => ({ sharing: 'local' })),
    } as unknown as Caching;
    const idGenerator = {
      generate: vi.fn(() => 1),
      generateString: vi.fn(() => 'generated-id'),
    };
    const container = new ServiceContainer();
    const config = await createConfig();
    container.instance(databaseManagerToken, database);
    container.instance(cachingToken, caching);
    container.instance(idGeneratorToken, idGenerator);
    const provider = new AuthenticationProvider({
      appName: 'main app',
      publicBasePath: '/main',
      config,
      container,
      paths: createAppPaths({ rootDir: '/test/app' }),
      router: new Hono(),
    });

    provider.register();
    const auth = container.resolve(authenticationToken);
    await auth.handler(
      new Request('http://localhost/api/auth/request-password-reset'),
      { clientAddress: '203.0.113.10' },
    );
    expect(authHandler).toHaveBeenLastCalledWith(expect.any(Request), {
      clientAddress: '203.0.113.10',
    });
    getSession.mockResolvedValueOnce({
      user: { id: 'user-1' },
      session: { id: 'session-1' },
    });

    expect(container.has(realtimePrincipalResolverToken)).toBe(true);
    await expect(
      container
        .resolve(realtimePrincipalResolverToken)
        .resolve(new Request('http://localhost/ws')),
    ).resolves.toEqual({ userId: 'user-1', sessionId: 'session-1' });
    getSession.mockRejectedValueOnce(new APIError('FORBIDDEN'));
    await expect(
      container
        .resolve(realtimePrincipalResolverToken)
        .resolve(new Request('http://localhost/ws')),
    ).resolves.toBeUndefined();
    expect(provider.name).toBe('@nocobase/app-plugin-authentication');
    expect(createAuthentication).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        connection,
        appName: 'main app',
        baseURL: 'https://example.com',
        basePath: '/main/api/auth',
        advanced: expect.objectContaining({
          cookiePrefix: 'main-app__%2Fmain',
          defaultCookieAttributes: { path: '/main' },
          useSecureCookies: true,
        }),
      }),
    );

    // A cache only this instance sees must not hold sessions and verification tokens.
    expect(createAuthentication.mock.calls[0]?.[0]).not.toHaveProperty(
      'secondaryStorage',
    );

    const generateId =
      createAuthentication.mock.calls[0]?.[0].advanced?.database?.generateId;
    expect(generateId?.({ model: 'user', size: 12 })).toBe('generated-id');

    const response = await auth.handler(
      new Request('http://localhost/api/auth/get-session'),
    );
    await expect(response.text()).resolves.toBe(
      'http://localhost/main/api/auth/get-session',
    );
  });

  it('selects password reset settings from the attached store before creating Auth', async () => {
    const container = createDependencies();
    const config = await createConfig();
    config.mergeDefaults({ config: { store: { type: 'database' } } });
    config.defineSections(
      defaultAppConfigs({ auth: defineAuthConfig({ defaults: {} }) }).sections!,
    );
    const provider = new AuthenticationProvider({
      appName: 'main',
      publicBasePath: '/main',
      config,
      container,
      paths: createAppPaths({ rootDir: '/test/app' }),
      router: new Hono(),
    });
    provider.register();
    await config.attachStore({
      name: 'database',
      shared: false,
      read: async () => ({
        revision: '1',
        entries: { 'auth.passwordReset.enabled': true },
      }),
      write: async () => {
        throw new Error('Unexpected write');
      },
    });
    await provider.boot();
    container.resolve(authenticationToken);
    expect(createAuthentication.mock.lastCall?.[0]?.passwordReset).toEqual({
      enabled: true,
    });
    expect(config.status().warnings).not.toContainEqual(
      expect.objectContaining({ code: 'CONFIG_READ_BEFORE_STORE' }),
    );
  });

  it('reads auth settings, password reset included, as the configuration has them when Auth is created', async () => {
    const container = new ServiceContainer();
    const config = await createConfig();
    container.instance(databaseManagerToken, {
      connection: vi.fn(() => ({})),
    } as unknown as DatabaseManager);
    container.instance(cachingToken, {
      getCache: vi.fn(),
      getCounter: vi.fn(() => ({ increment: vi.fn() })),
      describe: vi.fn(() => ({ sharing: 'local' })),
    } as unknown as Caching);
    container.instance(idGeneratorToken, {
      generate: vi.fn(() => 1),
      generateString: vi.fn(() => 'generated-id'),
    });
    const provider = new AuthenticationProvider({
      appName: 'main app',
      publicBasePath: '/main',
      config,
      container,
      paths: createAppPaths({ rootDir: '/test/app' }),
      router: new Hono(),
    });

    provider.register();
    // A later provider, such as Demo Mode, contributes auth defaults after Authentication registered.
    config.mergeDefaults({
      auth: {
        advanced: { defaultCookieAttributes: { sameSite: 'none' } },
        passwordReset: { enabled: true },
      },
    });
    container.resolve(authenticationToken);

    const options = createAuthentication.mock.lastCall?.[0];
    expect(options?.advanced?.defaultCookieAttributes).toMatchObject({
      sameSite: 'none',
    });
    // Password reset is changed on the settings page without a restart, so it is read when Auth is built too.
    expect(options?.passwordReset).toEqual({ enabled: true });
  });

  it('normalizes public paths, requests, and cookie prefixes', async () => {
    expect(resolvePublicPath('/api/auth', '/main')).toBe('/main/api/auth');
    expect(resolvePublicPath('/api/auth', '')).toBe('/api/auth');
    expect(resolvePublicPath('/', '/main')).toBe('/main/');
    expect(createCookiePrefix(' Main App ')).toBe('main-app__%2F');
    expect(createCookiePrefix('---')).toBe('nocobase3__%2F');

    const request = new Request(
      'http://localhost/api/auth/sign-in/username?from=login',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-test': 'value' },
        body: JSON.stringify({ username: 'admin' }),
        duplex: 'half',
      },
    );
    const publicRequest = toPublicRequest(request, '/main');

    expect(publicRequest.url).toBe(
      'http://localhost/main/api/auth/sign-in/username?from=login',
    );
    expect(publicRequest.headers.get('x-test')).toBe('value');
    await expect(publicRequest.json()).resolves.toEqual({ username: 'admin' });

    // The spelling the audit records is the one Better Auth serves, with or without a base path.
    for (const [base, expected] of [
      ['/main', 'http://localhost/main/api/auth/sign-in/email?x=1'],
      ['', 'http://localhost/api/auth/sign-in/email?x=1'],
    ] as const)
      expect(
        toPublicRequest(
          new Request('http://localhost/api//auth/sign-in/email//?x=1'),
          base,
        ).url,
      ).toBe(expected);
    const canonical = new Request('http://localhost/api/auth/get-session');
    expect(toPublicRequest(canonical, '')).toBe(canonical);
  });

  it('logs Better Auth at the application level with its details redacted at any depth', async () => {
    const log = { level: 'info', info: vi.fn(), warn: vi.fn() };
    const container = createDependencies();
    container.instance(loggingToken, {
      getLogger: () => log,
    } as never);
    const provider = new AuthenticationProvider({
      appName: 'main',
      publicBasePath: '/',
      config: await createConfig(),
      container,
      paths: createAppPaths({ rootDir: '/test/app' }),
      router: new Hono(),
    });
    provider.register();
    container.resolve(authenticationToken);
    const logger = createAuthentication.mock.lastCall?.[0]?.logger;
    expect(logger?.level).toBe('info');
    logger?.log?.('warn', 'Sign-in failed', {
      body: { email: 'a@example.com', password: 'secret-value' },
      headers: [{ authorization: 'Bearer abc', cookie: 'x=1' }],
    });
    expect(log.warn).toHaveBeenCalledWith(
      {
        details: [
          {
            body: { email: 'a@example.com', password: '[REDACTED]' },
            headers: [{ authorization: '[REDACTED]', cookie: '[REDACTED]' }],
          },
        ],
      },
      'Sign-in failed',
    );
    expect(redactLogDetails('header Bearer abc.def')).toBe(
      'header Bearer [REDACTED]',
    );
  });

  it('backs Better Auth with the cache only when every instance shares it', async () => {
    const container = createDependencies();
    const caching = container.resolve(cachingToken) as unknown as {
      describe: ReturnType<typeof vi.fn>;
    };
    caching.describe.mockReturnValue({ sharing: 'shared' });
    const provider = new AuthenticationProvider({
      appName: 'main',
      publicBasePath: '/',
      config: await createConfig(),
      container,
      paths: createAppPaths({ rootDir: '/test/app' }),
      router: new Hono(),
    });
    provider.register();
    container.resolve(authenticationToken);
    expect(createAuthentication.mock.lastCall?.[0]).toHaveProperty(
      'secondaryStorage',
    );
  });

  it('separates cookies of apps that share a host but not a port', () => {
    // A portless public origin is authoritative: no listen-port suffix.
    expect(
      createCookiePrefix('main', {
        publicOrigin: 'https://example.com',
        listenPort: 13000,
      }),
    ).toBe('main__%2F');
    // An explicit public port wins over the listen port a proxy hides.
    expect(
      createCookiePrefix('main', {
        publicOrigin: 'https://example.com:8443',
        listenPort: 13000,
      }),
    ).toBe('main-8443__%2F');
    // Development: no public origin, so the listen port is what separates
    // two copies of the same app.
    expect(createCookiePrefix('main', { listenPort: 13000 })).toBe(
      'main-13000__%2F',
    );
    expect(createCookiePrefix('main', { listenPort: 13001 })).toBe(
      'main-13001__%2F',
    );
    // An embedded app owns neither port; its complete mount path is still part of the name.
    expect(createCookiePrefix('main', {})).toBe('main__%2F');
    // A malformed origin falls back rather than throwing.
    expect(
      createCookiePrefix('main', {
        publicOrigin: 'not a url',
        listenPort: 13000,
      }),
    ).toBe('main-13000__%2F');
  });

  it.each([
    { mode: 'standalone' as const, cookiePrefix: 'main-app-13001__%2Fmain' },
    { mode: 'embedded' as const, cookiePrefix: 'main-app__%2Fmain' },
  ])(
    'uses the app-owned port for $mode cookie names',
    async ({ mode, cookiePrefix }) => {
      const container = createDependencies();
      createAuthentication.mockClear();

      new AuthenticationProvider({
        appName: 'main app',
        mode,
        publicBasePath: '/main',
        config: await createConfig({
          server: { host: '127.0.0.1', port: 13001, startLog: true },
        }),
        container,
        paths: createAppPaths({ rootDir: '/test/app' }),
        router: new Hono(),
      }).register();
      container.resolve(authenticationToken);

      expect(createAuthentication).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          advanced: expect.objectContaining({ cookiePrefix }),
        }),
      );
    },
  );
});

function createDependencies(): ServiceContainer {
  const container = new ServiceContainer();
  container.instance(databaseManagerToken, {
    connection: vi.fn(() => ({ kind: 'connection' })),
  } as unknown as DatabaseManager);
  container.instance(cachingToken, {
    getCache: vi.fn(() => ({
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      take: vi.fn(),
    })),
    getCounter: vi.fn(() => ({ increment: vi.fn() })),
    describe: vi.fn(() => ({ sharing: 'local' })),
  } as unknown as Caching);
  container.instance(idGeneratorToken, {
    generate: vi.fn(() => 1),
    generateString: vi.fn(() => 'generated-id'),
  });
  return container;
}

interface ConfigOverrides {
  readonly publicOrigin?: string;
  readonly server?: { host: string; port: number; startLog: boolean };
}

async function createConfig(
  overrides: ConfigOverrides = { publicOrigin: 'https://example.com' },
): Promise<AppConfig> {
  const config = new AppConfig();
  config.load({
    name: 'app',
    read: async () => ({
      kind: 'map',
      value: {
        app: {
          name: 'main app',
          publicOrigin: overrides.publicOrigin,
          publicBasePath: '/main',
          internalBasePath: '',
          publicApiUrl: '/main/api',
        },
        ...(overrides.server ? { server: overrides.server } : {}),
      },
    }),
  });
  config.load({
    name: 'test-auth-options',
    read: async () => ({
      kind: 'map',
      value: {
        auth: {
          emailAndPassword: { enabled: true, autoSignIn: false },
          session: { storeSessionInDatabase: true },
          secret: 'test-auth-secret-at-least-32-characters',
          advanced: { useSecureCookies: true },
        },
      },
    }),
  });
  await config.loadAll();
  return config;
}
