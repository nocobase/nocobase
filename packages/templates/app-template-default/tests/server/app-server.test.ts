import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../server/app.js';
import { assertPostgresTarget } from '../../server/test-data/provider.js';
import { dates } from '../../server/test-data/fixtures.js';
import authConfig from '../../server/config/auth.js';

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createTestAppConfig,
  type TestAppConfig,
} from '@nocobase/app-testing/server';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer as createHttpServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Hono } from 'hono';
import type { Knex } from 'knex';
import { createDefaultCachingConfig } from '@nocobase/caching';
import { CachingProvider } from '@nocobase/app-server/caching';
import { DriveProvider } from '@nocobase/app-server/drive';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import {
  LoggingProvider,
  requestLoggingMiddleware,
} from '@nocobase/app-server/logging';
import {
  QueueServiceProvider,
  type AppQueueConfig,
} from '@nocobase/app-server/queue';
import {
  SessionProvider,
  sessionHttpMiddleware,
} from '@nocobase/app-server/session';
import {
  runAppDatabaseTasks,
  type AppDatabaseConfig,
} from '@nocobase/app-server/database';
import { createAppPaths } from '@nocobase/app-server/config';
import {
  type AppIdentityConfig,
  type AppConfigAccessor,
} from '@nocobase/app-server/config';
import { startNodeAppServer } from '@nocobase/app-server/node';
import {
  createRealtimeService,
  realtimeServiceToken,
  type RealtimeServerMessage,
} from '@nocobase/app-server/realtime';
import {
  defineApiRoutes,
  healthCheckApiRoutes,
} from '@nocobase/app-server/router';
import {
  createServiceToken,
  ServiceContainer,
  ServiceProvider,
  ServiceProviderRegistry,
} from '@nocobase/service-provider';
import type {
  AppWebSocket,
  AppWebSocketReadyState,
} from '@nocobase/app-websocket';
import {
  databaseManagerToken,
  type DatabaseManager,
  type QueryAdapter,
} from '@nocobase/db';
import { createSilentLoggingConfig } from '@nocobase/logging';
import { spaRootRoutes } from '@nocobase/app-server/spa';
import { createNullSessionConfig } from '@nocobase/session';
import {
  joinBasePath,
  normalizeBasePath,
  resolveAppNameFromBasePath,
} from '@nocobase/app-server/support';
import {
  createAppDisposerRegistry,
  createPublicBasePathAdapter,
  resolveAppRuntime,
  type AppDisposer,
  type AppScope,
} from '@nocobase/app-server/runtime';
import { Application } from '@nocobase/app-server/application';
import {
  defineServerPlugin,
  defineServerPlugins,
  type AppServerPlugin,
  type ResolvedAppServerPlugins,
} from '@nocobase/app-server/plugins';
import authenticationServerPlugin from '@nocobase/app-plugin-authentication/server';
import authorizationServerPlugin, {
  authorizationToken,
} from '@nocobase/app-plugin-authorization/server';
import {
  requireAuthorization,
  requireSettings,
  settingsGuard,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import { DEFAULT_ACCESS_SETTINGS } from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import { SHARING_RULES_SETTINGS } from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import { RESTRICTION_RULES_SETTINGS } from '@nocobase/app-plugin-authz-restriction-rules/server/route-kit';

import { createServer as createEmbeddedServer } from '../../server/embedded.ts';
import { createStandaloneRuntimeScope } from '@nocobase/app-server/node';
import appRuntime from '../../server/runtime.ts';
import { runtimeWithoutPlugins } from '../helpers/reduced-runtime.js';
import serverPlugins from '../../server/plugins.ts';
import {
  createStandaloneServer,
  type StandaloneServer,
  type StandaloneServerOptions,
} from '../../server/standalone.ts';
type AppConfig = object;

process.env.AUTH_SECRET ??= 'test-auth-secret-at-least-32-characters';

interface CloseableResource {
  close(): Promise<void>;
}

interface FetchableResource {
  readonly fetch: (request: Request) => Response | Promise<Response>;
}

type TestApp = Application<AppConfig> & CloseableResource;

type TestStandaloneServerOptions = StandaloneServerOptions & {
  readonly clientDir?: string;
  /** Configuration merged into the runtime test configuration file. */
  readonly config?: Record<string, unknown>;
};

interface RegisteredTestDisposer {
  name: string;
  dispose: AppDisposer;
}

const apps: CloseableResource[] = [];
const servers: Server[] = [];
const tempDirs: string[] = [];
/** Test databases the applications above ran on, dropped once those applications have closed. */
const testConfigs: TestAppConfig[] = [];
const TEST_REALTIME_TOPIC = 'test:realtime';
const require = createRequire(import.meta.url);

function requestApp(
  app: FetchableResource,
  input: Request | string | URL,
  requestInit?: RequestInit,
): Response | Promise<Response> {
  const request =
    input instanceof Request ? input : new Request(input, requestInit);
  return app.fetch(request);
}

const ruleSettings = [
  DEFAULT_ACCESS_SETTINGS,
  SHARING_RULES_SETTINGS,
  RESTRICTION_RULES_SETTINGS,
];

// Ejected routes import the installed plugin's current constants but still use settings guards.
async function checkEjectedRuleAccess(
  container: ServiceContainer,
  headers: { cookie: string } | { 'x-api-key': string },
  // Whether a key follows its owner. One that does not holds none of these actions.
  follows = false,
) {
  const isKey = 'x-api-key' in headers;
  for (const id of ruleSettings) {
    for (const [method, action] of [
      ['GET', 'read'],
      ['POST', 'create'],
      ['PATCH', 'update'],
      ['DELETE', 'delete'],
    ]) {
      const router = new Hono()
        .onError((error, ctx) => {
          // An unknown settings ID can also return 403. Check the actual denial reason.
          if (!(error instanceof AuthorizationDeniedError)) throw error;
          return ctx.json(
            error.decision.reasons.map(({ code }) => code),
            error.status,
          );
        })
        .on(
          method,
          '/',
          requireAuthorization(container),
          settingsGuard(id, action),
          async (ctx) => {
            await requireSettings(ctx.var.authz, id, action);
            return ctx.body(null, 204);
          },
        );
      const response = await router.request('/', {
        method,
        headers: { origin: 'http://localhost', ...headers },
      });
      // The editor has View and Edit only. A key following its administrator takes every action.
      const allowed = isKey ? follows : method === 'GET' || method === 'PATCH';
      expect(response.status).toBe(allowed ? 204 : 403);
      if (isKey && !allowed)
        expect(await response.json()).toContain('KEY_SCOPE');
    }
  }
}

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(apps.splice(0).map((app) => app.close()));
  await Promise.all(testConfigs.splice(0).map((config) => config.dispose()));

  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }

  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        }),
    ),
  );
});

async function signIn(
  app: Parameters<typeof requestApp>[0] & {
    application: { publicBasePath: string };
  },
  username: string,
  password: string,
): Promise<string> {
  const response = await requestApp(
    app,
    `http://localhost${app.application.publicBasePath}/api/auth/sign-in/username`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    },
  );
  expect(response.status).toBe(200);
  return response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
}

describe('app server', () => {
  it('encrypts stored OAuth tokens', () => {
    expect(authConfig({} as never).account?.encryptOAuthTokens).toBe(true);
  });

  it('represents the NocoBase application separately from its Hono router', () => {
    const app = createTestApp({
      publicBasePath: '/app-template-default',
    });

    expect(app).toBeInstanceOf(Application);
    expect(app.router).not.toBe(app);
    expect(app.container).toBeDefined();
    expect(app.appName).toBe('app-template-default');
    expect(app.publicBasePath).toBe('/app-template-default');
    expect(app.config.get<AppIdentityConfig>('app')!.publicBasePath).toBe(
      '/app-template-default',
    );
  });

  it('passes the application to plugin providers', () => {
    let providerApplication: unknown;
    class TestPluginProvider extends ServiceProvider {
      public readonly name: string = '@nocobase/app-plugin-test';

      public override register(): void {
        providerApplication = this.app;
      }
    }

    const app = createTestApp({
      plugins: [
        defineServerPlugin<AppConfig>({
          baseDir: import.meta.dirname,
          packageName: '@nocobase/app-plugin-test',
          serviceProviders: [TestPluginProvider],
        }),
      ],
    });

    expect(providerApplication).toBe(app);
    expect(app.container).toBeInstanceOf(ServiceContainer);
    expect(app.container.resolve(realtimeServiceToken)).toBeDefined();
  });

  it('registers plugin API routes through the dedicated API router', async () => {
    const app = createTestApp({
      plugins: [
        defineServerPlugin<AppConfig>({
          baseDir: import.meta.dirname,
          packageName: '@nocobase/app-plugin-test',
          routes: [
            defineApiRoutes((application) => {
              const router = new Hono();
              router.get('/plugin-test', (context) =>
                context.json({ appName: application.appName }),
              );
              return router;
            }),
          ],
        }),
      ],
    });

    await app.start();

    const response = await requestApp(app, 'http://localhost/api/plugin-test');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ appName: app.appName });
  });

  it('starts service providers only through the asynchronous runtime path', async () => {
    const boot = vi.spyOn(ServiceProviderRegistry.prototype, 'bootAll');
    const start = vi.spyOn(ServiceProviderRegistry.prototype, 'startAll');
    const ready = vi.spyOn(ServiceProviderRegistry.prototype, 'readyAll');

    try {
      createTestApp({
        publicBasePath: '/low-level-app',
      });

      expect(boot).not.toHaveBeenCalled();
      expect(start).not.toHaveBeenCalled();
      expect(ready).not.toHaveBeenCalled();

      await createEmbeddedServer(
        await createEmbeddedTestScope({
          reuseSchema: true,
          id: 'provider-lifecycle-app',
          basePath: '/provider-lifecycle-app',
        }),
      );

      expect(boot).toHaveBeenCalledOnce();
      expect(start).toHaveBeenCalledOnce();
      expect(ready).toHaveBeenCalledOnce();
      expect(boot.mock.invocationCallOrder[0]).toBeLessThan(
        start.mock.invocationCallOrder[0],
      );
      expect(start.mock.invocationCallOrder[0]).toBeLessThan(
        ready.mock.invocationCallOrder[0],
      );
    } finally {
      boot.mockRestore();
      start.mockRestore();
      ready.mockRestore();
    }
  });

  it('creates embedded apps from a scope', async () => {
    const app = await createEmbeddedServer(
      await createEmbeddedTestScope({
        reuseSchema: true,
        id: 'app-template-default',
        basePath: '/embedded-app-template-default',
      }),
    );

    const response = await requestApp(app, 'http://localhost/api/healthz');
    const websocketEvents = await app.websocket?.(
      new Request('http://localhost/ws'),
    );

    await expect(response.json()).resolves.toEqual({
      ok: true,
      app: {
        name: app.appName,
        basePath: '/embedded-app-template-default',
      },
      basePath: '/embedded-app-template-default',
    });
    expect(websocketEvents).toMatchObject({
      onMessage: expect.any(Function),
    });
  });

  it('registers application-owned providers and routes from the runtime', async () => {
    const pluginServiceToken = createServiceToken<string>(
      '@nocobase/app-template-default/tests/plugin-service',
    );
    const providerCalls: string[] = [];
    class TestRuntimePluginProvider extends ServiceProvider<
      Application<AppConfig>
    > {
      public readonly name: string = '@nocobase/app-plugin-runtime-test';

      public override register(): void {
        providerCalls.push('plugin');
        this.app.container.instance(pluginServiceToken, 'plugin service');
      }
    }
    class TestRuntimeApplicationProvider extends ServiceProvider<
      Application<AppConfig>
    > {
      public readonly name: string =
        '@nocobase/app-template-default/runtime-test';

      public override register(): void {
        providerCalls.push(this.app.container.resolve(pluginServiceToken));
      }
    }
    const scope = await createEmbeddedTestScope({
      id: 'app-template-default',
      basePath: '/embedded-app-template-default',
    });
    const resolvedRuntime = await resolveAppRuntime(
      runtimeWithoutPlugins({
        routes: [
          defineApiRoutes(() =>
            new Hono().get('/test-runtime', (c) => c.json({ ok: true })),
          ),
        ],
        serviceProviders: [
          ...appRuntime.serviceProviders,
          TestRuntimeApplicationProvider,
        ],
      }),
      scope,
    );
    const application = createApp({
      ...resolvedRuntime,
      plugins: createResolvedTestServerPlugins([
        defineServerPlugin<AppConfig>({
          baseDir: import.meta.dirname,
          packageName: '@nocobase/app-plugin-runtime-test',
          serviceProviders: [TestRuntimePluginProvider],
        }),
      ]),
    });
    const app = trackCloseable(
      Object.assign(application, {
        close(): Promise<void> {
          return application.shutdown();
        },
      }),
    );
    await app.start();

    expect(providerCalls).toEqual(['plugin', 'plugin service']);
    const response = await requestApp(app, 'http://localhost/api/test-runtime');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it('routes authentication requests through the configured public auth URL', async () => {
    const app = createTestApp({
      publicOrigin: 'http://localhost',
      publicBasePath: '/main',
    });
    const mounted = createPublicBasePathAdapter(app, '/main');

    const response = await requestApp(
      mounted,
      'http://localhost/main/api/auth/sign-in/username',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username: 'missing-user',
          password: 'not-the-password',
        }),
      },
    );

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toEqual({
      code: 'INVALID_USERNAME',
      message: 'Username is invalid',
    });
  });

  it('exposes an app-local WebSocket handler outside the API namespace', async () => {
    const app = createTestApp({
      publicBasePath: '/app-template-default',
    });

    const response = await requestApp(app, 'http://localhost/ws');
    const websocketEvents = await app.websocket?.(
      new Request('http://localhost/ws'),
    );
    const missingEvents = await app.websocket?.(
      new Request('http://localhost/missing-ws'),
    );

    expect(response.status).toBe(426);
    expect(response.headers.get('upgrade')).toBe('websocket');
    await expect(response.json()).resolves.toEqual({
      error: 'WebSocket upgrade required',
    });
    expect(websocketEvents).toMatchObject({
      onMessage: expect.any(Function),
    });
    expect(missingEvents).toBeNull();
  });

  it('subscribes, publishes, and unsubscribes realtime messages', async () => {
    const realtime = createRealtimeService();
    realtime.registerTopic(TEST_REALTIME_TOPIC, { audience: 'public' });
    const websocket = createTestWebSocket();
    const connection = realtime.connect(websocket);

    await realtime.handleClientMessage(
      connection,
      JSON.stringify({
        type: 'subscribe',
        id: 'subscribe-test-topic',
        topic: TEST_REALTIME_TOPIC,
      }),
    );
    const subscribed = websocket.messages[0];

    expect(subscribed).toMatchObject({
      type: 'subscribed',
      id: 'subscribe-test-topic',
      topic: TEST_REALTIME_TOPIC,
      subscriptionId: expect.any(String),
    });

    await realtime.publish(TEST_REALTIME_TOPIC, 'tick');

    expect(websocket.messages[1]).toMatchObject({
      type: 'event',
      topic: TEST_REALTIME_TOPIC,
      payload: 'tick',
      publishedAt: expect.any(String),
    });

    await realtime.handleClientMessage(
      connection,
      JSON.stringify({
        type: 'unsubscribe',
        id: 'unsubscribe-test-topic',
        subscriptionId: (subscribed as { subscriptionId: string })
          .subscriptionId,
      }),
    );
    await realtime.publish(TEST_REALTIME_TOPIC, 'after unsubscribe');

    expect(websocket.messages[2]).toMatchObject({
      type: 'unsubscribed',
      id: 'unsubscribe-test-topic',
      subscriptionId: (subscribed as { subscriptionId: string }).subscriptionId,
      topic: TEST_REALTIME_TOPIC,
    });
    expect(websocket.messages).toHaveLength(3);

    await realtime.close();
  });

  it('registers embedded app resources with the scope', async () => {
    const registeredDisposers: RegisteredTestDisposer[] = [];
    const app = await createEmbeddedServer(
      await createEmbeddedTestScope(
        {
          reuseSchema: true,
          id: 'app-template-default',
          basePath: '/embedded-app-template-default',
        },
        registeredDisposers,
      ),
    );

    expect(typeof (app as { close?: unknown }).close).toBe('undefined');
    expect(registeredDisposers.map((disposer) => disposer.name)).toEqual([
      'application',
    ]);

    for (const disposer of [...registeredDisposers].reverse()) {
      await expect(disposer.dispose()).resolves.toBeUndefined();
      await expect(disposer.dispose()).resolves.toBeUndefined();
    }
  });

  it('serves embedded production SPA routes from the stripped app-host path', async () => {
    const root = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-embedded-client-'),
    );
    tempDirs.push(root);
    writeFileSync(
      path.join(root, 'index.html'),
      '<div id="root"></div><script type="module" src="/app-template-default/assets/index.js"></script>',
    );

    const app = await createEmbeddedServer(
      await createEmbeddedTestScope({
        reuseSchema: true,
        id: 'app-template-default',
        basePath: '/app-template-default',
        clientDir: root,
      }),
    );

    const response = await requestApp(app, 'http://localhost/');
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(readRuntimeConfig(html).config).toMatchObject({
      app: { basePath: '/app-template-default' },
      api: { baseURL: '/app-template-default/api' },
    });
    // The configuration block is the client's only source of runtime values; nothing is put on `window`.
    expect(html).not.toContain('window.');
  });

  it('publishes whether sign-up is open, and keeps the rest of auth off the page', async () => {
    const appRoot = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-embedded-root-'),
    );
    tempDirs.push(appRoot);
    const clientDir = path.join(appRoot, 'dist', 'client');
    mkdirSync(clientDir, { recursive: true });
    createEmbeddedPluginFixture(appRoot);
    writeFileSync(
      path.join(appRoot, 'config.yml'),
      [
        'auth:',
        '  secret: test-auth-secret-at-least-32-characters',
        '  emailAndPassword:',
        '    disableSignUp: true',
      ].join('\n'),
    );
    writeFileSync(
      path.join(clientDir, 'index.html'),
      '<script type="module" src="/app-template-default/assets/index.js"></script>',
    );

    const app = await createEmbeddedServer(
      await createEmbeddedTestScope({
        id: 'app-template-default',
        basePath: '/app-template-default',
        rootDir: appRoot,
        clientDir,
      }),
    );

    const html = await (await requestApp(app, 'http://localhost/')).text();
    const payload = JSON.parse(
      /<script id="nocobase-runtime-config" type="application\/json">(.*?)<\/script>/u.exec(
        html,
      )![1],
    ) as { config: Record<string, unknown>; public: Record<string, unknown> };
    expect(payload.public.auth).toEqual({
      emailAndPassword: { enabled: true, disableSignUp: true },
    });
    expect(payload.config.auth).toBeUndefined();
    expect(html).not.toContain('test-auth-secret-at-least-32-characters');
  });

  it('reads embedded runtime config from the application root without using process.env', async () => {
    const appRoot = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-embedded-root-'),
    );
    tempDirs.push(appRoot);
    const clientDir = path.join(appRoot, 'dist', 'client');
    mkdirSync(clientDir, { recursive: true });
    createEmbeddedPluginFixture(appRoot);
    writeFileSync(
      path.join(appRoot, 'config.yml'),
      [
        'auth:',
        '  secret: test-auth-secret-at-least-32-characters',
        'i18n:',
        '  defaultLocale: zh-CN',
      ].join('\n'),
    );
    writeFileSync(
      path.join(clientDir, 'index.html'),
      '<script type="module" src="/app-template-default/assets/index.js"></script>',
    );

    const app = await createEmbeddedServer(
      await createEmbeddedTestScope({
        id: 'app-template-default',
        basePath: '/app-template-default',
        rootDir: appRoot,
        clientDir,
      }),
    );

    const page = await requestApp(app, 'http://localhost/');
    const html = await page.text();
    // Read from the application root's config.yml, not from process.env.
    expect(readRuntimeConfig(html).public).toMatchObject({
      i18n: { defaultLocale: 'zh-CN' },
    });
  });

  it('requires a database for authentication', async () => {
    const app = createTestApp({ database: false });
    await expect(
      requestApp(app, 'http://localhost/api/auth/session'),
    ).rejects.toThrow('Authentication requires a database connection.');
  });

  it('keeps app-local API routes on the standalone server when Vite dev proxy is enabled', async () => {
    let viteRequestCount = 0;
    const viteDevUrl = await startHttpStub(() => {
      viteRequestCount += 1;
    });
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl }),
    );
    const publicBasePath = app.application.publicBasePath;

    const response = await requestApp(
      app,
      `http://localhost${publicBasePath}/api/healthz`,
    );

    await expect(response.json()).resolves.toEqual({
      ok: true,
      app: {
        name: app.application.appName,
        basePath: app.application.publicBasePath,
      },
      basePath: app.application.publicBasePath,
    });
    expect(viteRequestCount).toBe(0);
  });

  it('starts a fresh Default without example tables or APIs', async () => {
    const clientDir = mkdtempSync(
      path.join(tmpdir(), 'nocobase-default-fresh-client-'),
    );
    tempDirs.push(clientDir);
    const spaContent = '<main>Fresh Default test application</main>';
    // The fallback must not depend on a previous local client build.
    writeFileSync(path.join(clientDir, 'index.html'), spaContent);
    const app = trackCloseable(
      await createInstalledStandaloneServer({
        viteDevUrl: false,
        env: { APP_CONFIG_FILE: 'config.example.yml' },
        clientDir,
      }),
    );
    const database = app.application.container.resolve(databaseManagerToken);
    const client = await database.connection('main').client<Knex>();
    expect(await client.schema.hasTable('articles')).toBe(false);
    const tables: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await database
        .connection('main')
        .schemaInspector.listPhysicalCollections(cursor ? { cursor } : {});
      tables.push(...page.items.map((item) => item.tableName));
      cursor = page.nextCursor;
    } while (cursor);
    expect(tables.some((name) => name.includes('example'))).toBe(false);
    const baseUrl = `http://localhost${app.application.publicBasePath}`;
    for (const endpoint of ['articles', 'example', 'routesExample']) {
      const response = await requestApp(app, `${baseUrl}/api/${endpoint}`);
      // An unregistered API path is a JSON 404, never the application page.
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toMatchObject({
        error: { status: 'NOT_FOUND', reason: 'ROUTE_NOT_FOUND' },
      });
    }
  });

  it('starts and serves its pages when the default disk is an S3 disk without a bucket', async () => {
    const clientDir = mkdtempSync(
      path.join(tmpdir(), 'nocobase-default-no-bucket-client-'),
    );
    tempDirs.push(clientDir);
    writeFileSync(path.join(clientDir, 'index.html'), '<main>No bucket</main>');
    // Every plugin that reads Drive while booting must leave it to first use, so an administrator can still sign in
    // and open the file storage page to see why uploads fail.
    const app = trackCloseable(
      await createInstalledStandaloneServer({
        viteDevUrl: false,
        clientDir,
        config: {
          drive: {
            default: 's3',
            disks: {
              s3: {
                driver: 's3',
                bucket: '',
                region: 'us-east-1',
                visibility: 'private',
              },
            },
          },
        },
      }),
    );
    const response = await requestApp(
      app,
      `http://localhost${app.application.publicBasePath}/settings/file-storage`,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('No bucket');
  });

  it('serves Users and API Keys with the application authentication and permissions', async () => {
    const app = trackCloseable(
      await createInstalledStandaloneServer({
        viteDevUrl: false,
        // The key below follows its administrator, which the key rules refuse by default.
        config: { apiKeys: { allowSameAsMe: true } },
      }),
    );
    const baseUrl = `http://localhost${app.application.publicBasePath}`;
    const anonymous = await requestApp(app, `${baseUrl}/api/users`);
    expect(anonymous.status).toBe(401);

    const cookie = await signIn(app, 'nocobase', 'admin123');
    const users = await requestApp(app, `${baseUrl}/api/users`, {
      headers: { cookie },
    });
    expect(users.status).toBe(200);
    const created = await requestApp(
      app,
      `${baseUrl}/api/auth/api-key/create`,
      {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'template-integration' }),
      },
    );
    expect(created.status).toBe(200);
    const key = (await created.json()) as { id: string; key: string };
    const authenticated = await requestApp(
      app,
      `${baseUrl}/api/authorization/permissions`,
      { headers: { 'x-api-key': key.key } },
    );
    expect(authenticated.status).toBe(200);
    const { container } = app.application;
    const checkRuleAccess = async (secret: string, follows = false) => {
      await checkEjectedRuleAccess(container, { 'x-api-key': secret }, follows);
      for (const kind of [
        'defaultAccess',
        'sharingRules',
        'restrictionRules',
      ]) {
        for (const [method, suffix] of [
          ['GET', ''],
          ['POST', ''],
          ['PATCH', '/test'],
          ['DELETE', '/test'],
          ['GET', '/options'],
          ['GET', '/records/user'],
          ['GET', '/subjects/user'],
          ['POST', '/subjects/user/resolve'],
        ]) {
          const url = baseUrl + '/api/authorization/' + kind + suffix;
          const response = await requestApp(app, url, {
            method,
            headers: { 'x-api-key': secret },
          });
          const removed =
            kind === 'defaultAccess' && suffix.startsWith('/subjects');
          if (removed) expect(response.status).toBe(404);
          else if (follows) expect(response.status).not.toBe(403);
          else expect(response.status).toBe(403);
        }
      }
    };
    await checkRuleAccess(key.key, true);
    // Following the administrator grants no session-only operation.
    for (const [method, path] of [
      ['POST', 'webPush/subscriptions'],
      ['PATCH', 'webPush/subscriptions/missing'],
      ['POST', 'webPush/subscriptions/missing/test'],
      ['DELETE', 'webPush/subscriptions/missing'],
    ]) {
      const denied = await requestApp(app, baseUrl + '/api/' + path, {
        method,
        headers: { 'x-api-key': key.key },
      });
      expect({ path, status: denied.status }).toEqual({ path, status: 403 });
    }
    // A key that follows its administrator reads the directory as they do.
    const keyUsers = await requestApp(app, `${baseUrl}/api/users`, {
      headers: { 'x-api-key': key.key },
    });
    expect(keyUsers.status).toBe(200);

    const {
      data: [admin],
    } = (await users.json()) as { data: { id: string }[] };
    const peer = await requestApp(app, `${baseUrl}/api/users`, {
      method: 'POST',
      headers: {
        cookie,
        origin: 'http://localhost',
        'content-type': 'application/json',
        'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      },
      body: JSON.stringify({
        name: 'Directory peer',
        username: 'directorypeer',
        password: 'Directory-test-123!',
        email: 'peer@example.test',
      }),
    });
    expect(peer.status).toBe(201);
    const peerId = ((await peer.json()) as { data: { id: string } }).data.id;
    const sets = container.resolve(authorizationToken).permissionSets;
    await sets.create({
      key: 'rule-editor',
      grants: ruleSettings.map((id) => ({
        resource: { type: 'resource', id },
        actions: [{ action: 'view' }, { action: 'edit' }],
      })),
    });
    await sets.assign({
      subject: { type: 'user', id: peerId },
      permissionSet: 'rule-editor',
    });
    await checkEjectedRuleAccess(container, {
      cookie: await signIn(app, 'directorypeer', 'Directory-test-123!'),
    });

    const requestKey = async (path: string, grants: unknown[]) => {
      const response = await requestApp(app, `${baseUrl}/api/${path}`, {
        method: 'POST',
        headers: {
          cookie,
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          name: `directory-${path}`,
          expiresInDays: 7,
          permissions: { grants },
        }),
      });
      return response;
    };
    const issue = async (path: string, grants: unknown[]) => {
      const response = await requestKey(path, grants);
      expect(response.status).toBe(201);
      return ((await response.json()) as { data: { secret: string } }).data
        .secret;
    };
    const withoutRead = await issue('systemApiKeys', []);
    expect(
      (
        await requestApp(app, `${baseUrl}/api/users`, {
          headers: { 'x-api-key': withoutRead },
        })
      ).status,
    ).toBe(403);
    for (const path of ['systemApiKeys', 'apiKeys']) {
      const directory = { type: 'resource', id: 'users' };
      expect(
        (
          await requestKey(path, [
            {
              resource: { type: 'page', id: 'settings.users' },
              actions: [{ action: 'access' }],
            },
          ])
        ).status,
      ).toBe(400);
      const selected = await issue(path, [
        {
          resource: directory,
          actions: [
            {
              action: 'view',
              policy: {
                type: 'composite',
                scopes: { user: { type: 'records', ids: [admin.id] } },
              },
            },
          ],
        },
      ]);
      await checkRuleAccess(selected);
      const limited = await requestApp(app, baseUrl + '/api/users', {
        headers: { 'x-api-key': selected },
      });
      expect(await limited.json()).toMatchObject({
        data: [{ id: admin.id }],
        meta: { total: 1 },
      });
      const legacy = await issue(path, [
        { resource: { type: 'user', id: '*' }, actions: [{ action: 'read' }] },
      ]);
      expect(
        (
          await requestApp(app, baseUrl + '/api/users', {
            headers: { 'x-api-key': legacy },
          })
        ).status,
      ).toBe(200);
      const secret = await issue(path, [
        {
          resource: { type: 'resource', id: 'users' },
          actions: [{ action: 'view' }],
        },
      ]);
      const call = async (suffix: string, method = 'GET', body?: unknown) =>
        requestApp(app, `${baseUrl}/api/users${suffix}`, {
          method,
          headers: { 'x-api-key': secret, 'content-type': 'application/json' },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const list = await call('');
      expect(list.status).toBe(200);
      const { data } = (await list.json()) as {
        data: Record<string, unknown>[];
      };
      const account = data.find((item) => item.id === admin.id)!;
      expect(account).toMatchObject({
        id: admin.id,
        roleScopes: expect.any(Object),
      });
      expect(Object.keys(account).sort()).toEqual([
        'createdAt',
        'disabledAt',
        'email',
        'emailVerified',
        'id',
        'name',
        'roleScopes',
        'updatedAt',
        'username',
      ]);
      const profile = await call(`/${admin.id}`);
      expect(profile.status).toBe(200);
      expect(await profile.json()).toEqual({ data: account });
      for (const suffix of ['/options', '/scopes/types', '/scopes/candidates'])
        expect((await call(suffix)).status).toBe(200);
      const conditions = [{ type: 'users', params: { userIds: [admin.id] } }];
      const resolved = await call('/scopes/resolve', 'POST', { conditions });
      expect(resolved.status).toBe(200);
      expect(await resolved.json()).toMatchObject({
        data: { userIds: [admin.id] },
      });
      expect(
        (
          await call('/scopes/resolve', 'POST', {
            conditions,
            subjectId: peerId,
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await call('/scopes/resolve', 'POST', {
            conditions,
            subjectId: randomUUID(),
          })
        ).status,
      ).toBe(404);
      for (const [method, suffix] of [
        ['POST', ''],
        ['POST', '/invitations'],
        ['PATCH', '/' + admin.id],
        ['DELETE', '/' + admin.id],
        ['PUT', '/' + admin.id + '/roleScopes/app'],
        ...['disable', 'enable', 'resetPassword', 'revokeSessions'].map(
          (action) => ['POST', '/' + admin.id + '/' + action],
        ),
        ['GET', '/me/preferences'],
        ['PATCH', '/me/preferences'],
        ['PUT', '/me/preferences/theme'],
        ['DELETE', '/me/preferences/theme'],
      ]) {
        expect((await call(suffix, method)).status).toBe(403);
      }
    }
    const revoked = await requestApp(
      app,
      `${baseUrl}/api/auth/api-key/delete`,
      {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ keyId: key.id }),
      },
    );
    expect(revoked.status).toBe(200);
    const rejected = await requestApp(
      app,
      `${baseUrl}/api/authorization/permissions`,
      { headers: { 'x-api-key': key.key } },
    );
    expect(rejected.status).toBe(401);
  });

  it('limits the roles a scoped key or a role manager hands out in the application', async () => {
    const app = trackCloseable(
      await createInstalledStandaloneServer({ viteDevUrl: false }),
    );
    const baseUrl = `http://localhost${app.application.publicBasePath}`;
    const cookie = await signIn(app, 'nocobase', 'admin123');
    const { container } = app.application;
    const sets = container.resolve(authorizationToken).permissionSets;
    await sets.create({ key: 'rule-editor', grants: [] });
    const issue = async (path: string, grants: unknown[]) => {
      const response = await requestApp(app, `${baseUrl}/api/${path}`, {
        method: 'POST',
        headers: {
          cookie,
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          name: 'delegation',
          expiresInDays: 7,
          permissions: { grants },
        }),
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as { data: { secret: string } }).data
        .secret;
    };
    // A scoped key hands out only roles it could grant itself, whichever users endpoint assigns them.
    const directory = {
      resource: { type: 'resource', id: 'users' },
      actions: ['view', 'create', 'edit', 'assignRole', 'invite'].map(
        (action) => ({ action }),
      ),
    };
    const roleEditor = {
      resource: { type: 'resource', id: 'authorization.roles' },
      actions: [{ action: 'view' }, { action: 'edit' }],
    };
    await sets.create({ key: 'role-editor', grants: [roleEditor] });
    const roleScopes = { app: ['role-editor'] };
    const change = async (
      headers: Record<string, string>,
      method: string,
      suffix: string,
      body: unknown,
    ) => {
      const response = await requestApp(app, baseUrl + '/api/users' + suffix, {
        method,
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
          'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return response.status;
    };
    const invited = async (email: string) => {
      const response = await requestApp(
        app,
        `${baseUrl}/api/users/invitations`,
        {
          method: 'POST',
          headers: {
            cookie,
            origin: 'http://localhost',
            'content-type': 'application/json',
          },
          body: JSON.stringify({ emails: [email], roleScopes }),
        },
      );
      const { data } = (await response.json()) as {
        data: { invitationId: string }[];
      };
      return data[0].invitationId;
    };
    expect(
      await change({ cookie }, 'POST', '', {
        name: 'Directory peer',
        username: 'directorypeer',
        password: 'Directory-test-123!',
        email: 'peer@example.test',
        roleScopes: { app: ['rule-editor'] },
      }),
    ).toBe(201);
    const { data: found } = (await (
      await requestApp(app, `${baseUrl}/api/users?q=directorypeer`, {
        headers: { cookie },
      })
    ).json()) as { data: { id: string }[] };
    const peerId = found[0].id;
    const pending = await invited('pending@example.test');
    const assignments = (name: string) =>
      [
        [
          'POST',
          '',
          {
            name,
            username: name,
            email: `${name}@example.test`,
            password: 'Directory-test-123!',
            roleScopes,
          },
          201,
        ],
        ['PATCH', `/${peerId}`, { roleScopes }, 200],
        [
          'PUT',
          `/${peerId}/roleScopes/app`,
          { value: ['rule-editor', 'role-editor'] },
          200,
        ],
        [
          'POST',
          '/invitations',
          { emails: [`${name}.invited@example.test`], roleScopes },
          201,
        ],
        ['POST', `/invitations/${pending}/resend`, undefined, 200],
      ] as const;
    const limitedKey = {
      'x-api-key': await issue('apiKeys', [directory]),
    };
    for (const [method, suffix, body] of assignments('limited'))
      expect
        .soft(
          await change(limitedKey, method, suffix, body),
          `${method} /users${suffix}`,
        )
        .toBe(403);
    // Roles the account already has may stay, and may be removed.
    for (const value of [['rule-editor'], []])
      expect(
        await change(limitedKey, 'PUT', `/${peerId}/roleScopes/app`, { value }),
      ).toBe(200);
    const equalKey = {
      'x-api-key': await issue('apiKeys', [directory, roleEditor]),
    };
    for (const [headers, name] of [
      [equalKey, 'equal'],
      [{ cookie }, 'session'],
    ] as const)
      for (const [method, suffix, body, status] of assignments(name).filter(
        ([, , value]) => !(value && 'value' in value),
      ))
        expect
          .soft(
            await change(headers, method, suffix, body),
            `${name}: ${method} /users${suffix}`,
          )
          .toBe(status);
    // The peer now holds the role editor role, and edits a role inside a receipt transaction.
    await sets.create({ key: 'edited', grants: [] });
    const peerCookie = await signIn(
      app,
      'directorypeer',
      'Directory-test-123!',
    );
    for (const [grants, status] of [
      [[directory], 403],
      [[roleEditor], 200],
    ] as const) {
      const response = await requestApp(
        app,
        `${baseUrl}/api/authorization/permissionSets/edited`,
        {
          method: 'PATCH',
          headers: {
            cookie: peerCookie,
            origin: 'http://localhost',
            'content-type': 'application/json',
            'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
          },
          body: JSON.stringify({ grants }),
        },
      );
      expect(response.status).toBe(status);
    }
  });

  it('mounts standalone app-local routes behind the public base path', async () => {
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl: false }),
    );
    const publicBasePath = app.application.publicBasePath;
    const expectedHealth = {
      ok: true,
      app: {
        name: app.application.appName,
        basePath: publicBasePath,
      },
      basePath: publicBasePath,
    };

    const rootHealth = await requestApp(app, 'http://localhost/healthz');
    const appHealth = await requestApp(
      app,
      `http://localhost${publicBasePath}/api/healthz`,
    );
    const bareLocalApi = await requestApp(app, 'http://localhost/api/healthz');

    await expect(appHealth.json()).resolves.toEqual(expectedHealth);
    expect(rootHealth.status).toBe(404);
    expect(bareLocalApi.status).toBe(404);
    await app.close();
  });

  it('mounts standalone WebSocket handlers behind the public base path', async () => {
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl: false }),
    );
    const publicBasePath = app.application.publicBasePath;

    const bareResult = await app.websocket?.(
      new Request('http://localhost/ws'),
    );
    const mountedResult = await app.websocket?.(
      new Request(`http://localhost${publicBasePath}/ws`),
    );

    expect(bareResult).toBeNull();
    expect(mountedResult).toMatchObject({
      onMessage: expect.any(Function),
    });
  });

  it('accepts standalone WebSocket upgrades through the public base path', async () => {
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl: false }),
    );
    app.application.container
      .resolve(realtimeServiceToken)
      .registerTopic(TEST_REALTIME_TOPIC, { audience: 'public' });
    const serverUrl = await startStandaloneTestServer(app);
    const websocket = new WebSocket(
      `${serverUrl}${app.application.publicBasePath}/ws`,
    );

    await waitForWebSocketOpen(websocket);
    const subscribed = waitForWebSocketJsonMessage(
      websocket,
      (message) => message.type === 'subscribed',
    );
    websocket.send(
      JSON.stringify({
        type: 'subscribe',
        id: 'test-topic',
        topic: TEST_REALTIME_TOPIC,
      }),
    );

    await expect(subscribed).resolves.toMatchObject({
      type: 'subscribed',
      id: 'test-topic',
      topic: TEST_REALTIME_TOPIC,
      subscriptionId: expect.any(String),
    });

    const close = waitForWebSocketClose(websocket);
    websocket.close();
    await close;
  });

  it('closes standalone WebSocket connections when the app closes', async () => {
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl: false }),
    );
    const serverUrl = await startStandaloneTestServer(app);
    const websocket = new WebSocket(
      `${serverUrl}${app.application.publicBasePath}/ws`,
    );

    await waitForWebSocketOpen(websocket);
    const close = waitForWebSocketClose(websocket);

    await app.close();

    await expect(close).resolves.toMatchObject({
      code: 1001,
      reason: 'app runtime closed',
    });
  });

  it('returns a closable standalone app', async () => {
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl: false }),
    );

    expect(typeof app.close).toBe('function');
    await expect(app.close()).resolves.toBeUndefined();
    await expect(app.close()).resolves.toBeUndefined();
  });

  it('owns standalone cancellation and disposal through its scope', async () => {
    const scope = createStandaloneRuntimeScope({
      rootDir: path.resolve(import.meta.dirname, '../..'),
      env: { APP_VITE_DEV_URL: 'false' },
    });
    const events: string[] = [];
    scope.onBeforeDestroy(() => {
      events.push('before-destroy');
    });
    scope.registerDisposer('test-resource', () => {
      events.push('dispose');
    });

    expect(scope.mode).toBe('standalone');
    expect(scope.signal.aborted).toBe(false);

    await scope.destroy();
    await scope.destroy();

    expect(scope.signal.aborted).toBe(true);
    expect(events).toEqual(['before-destroy', 'dispose']);
  });

  it('proxies standalone SPA routes to Vite dev server with the public base path restored', async () => {
    const viteDevUrl = await startHttpStub((_request, response) => {
      response.setHeader('content-type', 'application/json; charset=utf-8');
      response.end(
        JSON.stringify({
          method: _request.method,
          url: _request.url,
          origin: _request.headers.origin,
          referer: _request.headers.referer,
        }),
      );
    });
    const app = trackCloseable(
      await createIsolatedStandaloneServer({ viteDevUrl }),
    );
    const publicBasePath = app.application.publicBasePath;
    const requestPath = `${publicBasePath}/settings?tab=apps`;

    const response = await requestApp(app, `http://localhost${requestPath}`, {
      headers: {
        origin: 'http://localhost',
        referer: `http://localhost${publicBasePath}/`,
      },
    });

    expect(response.status).toBe(200);
    const viteOrigin = new URL(viteDevUrl).origin;
    await expect(response.json()).resolves.toEqual({
      method: 'GET',
      url: requestPath,
      origin: viteOrigin,
      referer: `${viteOrigin}${publicBasePath}/`,
    });
    await app.close();
  });

  it('injects browser runtime config when serving the production SPA index', async () => {
    const root = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-client-'),
    );
    tempDirs.push(root);
    const indexPath = path.join(root, 'index.html');
    writeFileSync(
      indexPath,
      [
        '<!doctype html>',
        '<html>',
        '<body>',
        '<div id="root"></div>',
        '<script type="module" src="/app-template-default/assets/index.js"></script>',
        '</body>',
        '</html>',
      ].join(''),
    );

    const app = createTestApp({
      publicBasePath: '/app-template-default',
      spa: {
        indexPath,
      },
    });

    const response = await requestApp(app, 'http://localhost/settings');
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(readRuntimeConfig(html).config).toMatchObject({
      app: { basePath: '/app-template-default' },
      api: { baseURL: '/app-template-default/api' },
    });
    // The configuration block is the client's only source of runtime values; nothing is put on `window`.
    expect(html).not.toContain('window.');
    expect(html.indexOf('nocobase-runtime-config')).toBeLessThan(
      html.indexOf('<script type="module"'),
    );
  });

  it('serves production SPA assets before the SPA fallback', async () => {
    const root = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-client-'),
    );
    tempDirs.push(root);
    mkdirSync(path.join(root, 'assets'));
    writeFileSync(
      path.join(root, 'index.html'),
      '<script type="module" src="/app-template-default/assets/index.js"></script>',
    );
    writeFileSync(
      path.join(root, 'assets/index.js'),
      'console.log("app-template-default asset");',
    );

    const app = createTestApp({
      publicBasePath: '/app-template-default',
      spa: {
        indexPath: path.join(root, 'index.html'),
      },
    });

    const response = await requestApp(app, 'http://localhost/assets/index.js');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe(
      'text/javascript; charset=utf-8',
    );
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    await expect(response.text()).resolves.toBe(
      'console.log("app-template-default asset");',
    );
  });

  it('does not return the SPA index for missing production SPA assets', async () => {
    const root = mkdtempSync(
      path.join(tmpdir(), 'nocobase-app-template-default-client-'),
    );
    tempDirs.push(root);
    mkdirSync(path.join(root, 'assets'));
    writeFileSync(
      path.join(root, 'index.html'),
      '<main>app-template-default app</main>',
    );

    const app = createTestApp({
      publicBasePath: '/app-template-default',
      spa: {
        indexPath: path.join(root, 'index.html'),
      },
    });

    const response = await requestApp(
      app,
      'http://localhost/assets/missing.js',
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('application/json');
    await expect(response.json()).resolves.toEqual({
      error: 'Not found',
    });
  });
});

async function startStandaloneTestServer(
  app: StandaloneServer,
): Promise<string> {
  let listenInfo: AddressInfo | undefined;
  const server = (await startNodeAppServer(app, {
    hostname: '127.0.0.1',
    port: 0,
    registerProcessSignals: false,
    onListen: (info) => {
      listenInfo = info;
    },
  })) as Server;
  servers.push(server);

  if (!listenInfo) {
    throw new Error('Node app server started without listen information.');
  }

  return `ws://${normalizeListenAddress(listenInfo)}:${listenInfo.port}`;
}

function normalizeListenAddress(info: AddressInfo): string {
  return info.address === '::' ? '127.0.0.1' : info.address;
}

function waitForWebSocketOpen(websocket: WebSocket): Promise<void> {
  if (websocket.readyState === WebSocket.OPEN) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const cleanup = (): void => {
      websocket.removeEventListener('open', handleOpen);
      websocket.removeEventListener('error', handleError);
    };
    const handleOpen = (): void => {
      cleanup();
      resolve();
    };
    const handleError = (): void => {
      cleanup();
      reject(new Error('WebSocket failed to open.'));
    };

    websocket.addEventListener('open', handleOpen);
    websocket.addEventListener('error', handleError);
  });
}

function waitForWebSocketJsonMessage(
  websocket: WebSocket,
  predicate: (message: RealtimeServerMessage) => boolean,
): Promise<RealtimeServerMessage> {
  return new Promise((resolve, reject) => {
    const cleanup = (): void => {
      websocket.removeEventListener('message', handleMessage);
      websocket.removeEventListener('error', handleError);
    };
    const handleMessage = (event: MessageEvent): void => {
      try {
        const message = JSON.parse(String(event.data)) as RealtimeServerMessage;
        if (!predicate(message)) {
          return;
        }

        cleanup();
        resolve(message);
      } catch (error) {
        cleanup();
        reject(error);
      }
    };
    const handleError = (): void => {
      cleanup();
      reject(new Error('WebSocket message failed.'));
    };

    websocket.addEventListener('message', handleMessage);
    websocket.addEventListener('error', handleError);
  });
}

function waitForWebSocketClose(websocket: WebSocket): Promise<CloseEvent> {
  return new Promise((resolve) => {
    websocket.addEventListener('close', (event) => resolve(event), {
      once: true,
    });
  });
}

interface TestWebSocket extends AppWebSocket {
  readonly messages: RealtimeServerMessage[];
}

function createTestWebSocket(): TestWebSocket {
  let readyState: AppWebSocketReadyState = 1;
  const messages: RealtimeServerMessage[] = [];

  return {
    url: new URL('ws://localhost/ws'),
    protocol: null,
    messages,
    get readyState() {
      return readyState;
    },
    send(data) {
      messages.push(JSON.parse(String(data)) as RealtimeServerMessage);
    },
    close() {
      readyState = 3;
    },
  };
}

function startHttpStub(
  handler?: Parameters<typeof createHttpServer>[0],
): Promise<string> {
  const server = createHttpServer(handler);
  servers.push(server);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to resolve Vite stub address.'));
        return;
      }

      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

interface CreateTestAppOptions {
  publicOrigin?: string;
  publicBasePath?: string;
  database?: DatabaseManager | false;
  queue?: AppQueueConfig;
  plugins?: readonly AppServerPlugin<AppConfig>[];
  spa?: {
    indexPath?: string;
  };
}

/** Queue state files of a test application stay in a temporary directory. */
function createTestQueueConfig(): AppQueueConfig {
  return {
    default: 'memory',
    backends: {
      memory: {
        adapter: 'inMemory',
        persistence: {
          path: mkdtempSync(
            path.join(tmpdir(), 'nocobase-app-template-default-queue-'),
          ),
        },
      },
    },
  };
}

function createTestApp(options: CreateTestAppOptions = {}): TestApp {
  const publicBasePath = normalizeBasePath(
    options.publicBasePath ?? '/app-template-default',
  );
  const configValues = {
    app: {
      name: resolveAppNameFromBasePath(publicBasePath, 'app-template-default'),
      publicOrigin: options.publicOrigin,
      publicBasePath,
      internalBasePath: '',
      publicApiUrl: joinBasePath(publicBasePath, '/api'),
    },
    auth: {
      secret: 'test-auth-secret-at-least-32-characters',
      emailAndPassword: {
        enabled: true,
      },
    },
    caching: createDefaultCachingConfig(),
    database: {
      default: 'none',
      connections: {},
      migrations: {
        directory: '',
        autoRun: false,
      },
      seeds: {
        directory: '',
        autoRun: false,
      },
    },
    drive: {
      default: 'local',
      disks: {
        local: {
          driver: 'fs' as const,
          location: path.join(tmpdir(), 'nocobase-app-server-test-drive'),
          visibility: 'private' as const,
        },
      },
    },
    logging: createSilentLoggingConfig(),
    queue: options.queue ?? createTestQueueConfig(),
    session: createNullSessionConfig(),
    snowflake: {
      workerId: 0,
    },
    server: {
      host: '127.0.0.1',
      port: 0,
      startLog: false,
      viteDevUrl: undefined,
    },
    spa: {
      indexPath:
        options.spa?.indexPath ?? path.resolve(process.cwd(), 'index.html'),
    },
  };
  const config = createTestConfig(configValues);
  const storageDir = mkdtempSync(
    path.join(tmpdir(), 'app-template-default-storage-'),
  );
  tempDirs.push(storageDir);
  const paths = createAppPaths({
    rootDir: '/test/app-template-default',
    storageDir,
  });
  const database =
    options.database === false
      ? undefined
      : (options.database ?? createMockDatabase([]));
  class TestDatabaseProvider extends ServiceProvider<Application<AppConfig>> {
    public readonly name: string = 'test-database';

    public override register(): void {
      if (database) {
        this.app.container.instance(databaseManagerToken, database);
      }
    }

    public override async shutdown(): Promise<void> {
      await database?.destroy();
    }
  }
  const app = new Application({
    config,
    appName: configValues.app.name,
    publicBasePath: configValues.app.publicBasePath,
    paths,
  });
  configValues.auth = { ...authConfig({} as never), ...configValues.auth };
  if (database) {
    app.addServiceProvider(TestDatabaseProvider);
  }
  app.addServiceProvider(LoggingProvider);
  app.addServiceProvider(CachingProvider);
  app.addServiceProvider(IdGeneratorProvider);
  app.addServiceProvider(SessionProvider);
  app.addServiceProvider(DriveProvider);
  app.addServiceProvider(QueueServiceProvider);
  app.addHttpMiddleware(requestLoggingMiddleware);
  app.addHttpMiddleware(sessionHttpMiddleware);
  app.addRoutes(healthCheckApiRoutes);
  app.addServerPlugins(
    createResolvedTestServerPlugins([
      authenticationServerPlugin,
      authorizationServerPlugin,
      ...(options.plugins ?? []),
    ]),
  );
  app.addRoutes(spaRootRoutes);
  app.registerProviders();

  return trackCloseable(
    Object.assign(app, {
      close: (): Promise<void> => app.shutdown(),
    }),
  );
}

function createResolvedTestServerPlugins(
  plugins: readonly AppServerPlugin<AppConfig>[],
): ResolvedAppServerPlugins<AppConfig> {
  const definitions = defineServerPlugins<AppConfig>(plugins);

  return {
    appPackageName: '@nocobase/app-template-default',
    plugins: definitions.plugins.map((definition) => ({
      definition,
      metadata: {
        packageName: definition.packageName,
        version: 'test',
        rootDir: `/test/plugins/${definition.packageName}`,
        baseDir: definition.baseDir,
        jobLocations: [],
      },
    })),
  };
}

function createTestConfig(
  values: Readonly<Record<string, unknown>>,
): AppConfigAccessor {
  return {
    get: <TValue>(definition: string): TValue => values[definition] as TValue,
    raw: () => values,
    reload: () => Promise.resolve({ changedNamespaces: [] }),
    subscribe: () => () => undefined,
  };
}

async function createEmbeddedTestScope(
  {
    reuseSchema,
    ...options
  }: Omit<AppScope, 'registerDisposer'> & { reuseSchema?: boolean },
  registeredDisposers: RegisteredTestDisposer[] = [],
): Promise<AppScope> {
  const lifecycle = createAppDisposerRegistry();
  const sourceRoot = path.resolve(import.meta.dirname, '../..');
  const databaseDir = mkdtempSync(
    path.join(tmpdir(), 'nocobase-app-template-default-database-'),
  );
  tempDirs.push(databaseDir);
  apps.push({
    close: () => lifecycle.disposeAll(),
  });

  return {
    ...options,
    env: {
      DB_MIGRATIONS_AUTO_RUN: 'true',
      ...options.env,
      APP_CONFIG_FILE: options.rootDir
        ? undefined
        : await writeRuntimeTestConfig(
            databaseDir,
            options.env,
            {},
            reuseSchema,
          ),
    },
    paths:
      options.paths ??
      (options.rootDir
        ? undefined
        : {
            rootDir: sourceRoot,
            serverDir: path.join(sourceRoot, 'server'),
            databaseDir: path.join(sourceRoot, 'database'),
            clientDir:
              options.clientDir ?? path.join(sourceRoot, 'dist/client'),
            storageDir: options.dataDir ?? path.join(sourceRoot, 'storage'),
          }),
    registerDisposer(name, dispose) {
      registeredDisposers.push({ name, dispose });
      lifecycle.registerDisposer(name, dispose);
    },
  };
}

async function createIsolatedStandaloneServer(
  options: TestStandaloneServerOptions = {},
): Promise<StandaloneServer> {
  const sourceRoot = path.resolve(import.meta.dirname, '../..');
  const databaseDir = mkdtempSync(
    path.join(tmpdir(), 'nocobase-app-template-default-standalone-database-'),
  );
  tempDirs.push(databaseDir);

  return createStandaloneServer({
    ...options,
    env: {
      DB_MIGRATIONS_AUTO_RUN: 'true',
      ...options.env,
      APP_CONFIG_FILE: await writeRuntimeTestConfig(
        databaseDir,
        options.env,
        options.config,
        !options.env && !options.config,
      ),
    },
    paths: {
      rootDir: sourceRoot,
      serverDir: path.join(sourceRoot, 'server'),
      databaseDir: path.join(sourceRoot, 'database'),
      clientDir: options.clientDir ?? path.join(sourceRoot, 'dist/client'),
      storageDir: path.join(sourceRoot, 'storage'),
    },
  });
}

function createInstalledStandaloneServer(
  options: TestStandaloneServerOptions = {},
): Promise<StandaloneServer> {
  return createIsolatedStandaloneServer({
    ...options,
    env: {
      ...options.env,
      DB_MIGRATIONS_AUTO_RUN: 'true',
      DB_SEEDS_AUTO_RUN: 'true',
    },
  });
}

function createEmbeddedPluginFixture(rootDir: string): void {
  // Derived from the composition root rather than written out again. The embedded server resolves every plugin
  // `server/plugins.ts` declares, and a temporary root resolves nothing it is not given, so a separate list has to
  // be updated whenever a plugin is registered — and a copy of a list is a copy that goes stale.
  //
  // It went stale here without failing, which is the part worth knowing. `require.resolve` falls back to NODE_PATH,
  // and vitest sets NODE_PATH to pnpm's hidden hoisted directory, so a plugin the fixture never symlinked was still
  // found — through a path that has nothing to do with the application root this test claims to resolve from.
  // Whether that fallback happens to hold a given package depends on install history, so the same commit passed in
  // CI and failed locally once the list fell behind. Deriving the list removes the guess: every declared plugin is
  // symlinked, and resolution comes from the root under test.
  const pluginPackages = serverPlugins.plugins.map(
    (plugin) => plugin.packageName,
  );
  writeFileSync(
    path.join(rootDir, 'package.json'),
    JSON.stringify({
      name: '@nocobase/app-template-test',
      nocobase: {
        plugins: Object.fromEntries(
          pluginPackages.map((packageName) => [packageName, { enabled: true }]),
        ),
      },
    }),
  );

  for (const packageName of pluginPackages) {
    const packageRoot = path.dirname(
      require.resolve(`${packageName}/package.json`),
    );
    const target = path.join(
      rootDir,
      'node_modules',
      ...packageName.split('/'),
    );
    mkdirSync(path.dirname(target), { recursive: true });
    symlinkSync(packageRoot, target, 'junction');
  }
}

function trackCloseable<T extends CloseableResource>(resource: T): T {
  apps.push(resource);
  return resource;
}

function createMockDatabase(
  rows: unknown[],
  insertedRows: unknown[] = [],
): DatabaseManager {
  const query = createMockQuery(rows, insertedRows);
  return {
    connection: (() => ({ query })) as DatabaseManager['connection'],
    builder: (() => {
      throw new Error('Not implemented.');
    }) as DatabaseManager['builder'],
    query: (() => query) as DatabaseManager['query'],
    createMigrator: (() => {
      throw new Error('Not implemented.');
    }) as DatabaseManager['createMigrator'],
    createSeeder: (() => {
      throw new Error('Not implemented.');
    }) as DatabaseManager['createSeeder'],
    connect: (() =>
      Promise.reject(
        new Error('Not implemented.'),
      )) as DatabaseManager['connect'],
    transaction: (() =>
      Promise.reject(
        new Error('Not implemented.'),
      )) as DatabaseManager['transaction'],
    disconnect: (() => Promise.resolve()) as DatabaseManager['disconnect'],
    reconnect: (() =>
      Promise.reject(
        new Error('Not implemented.'),
      )) as DatabaseManager['reconnect'],
    destroy: (() => Promise.resolve()) as DatabaseManager['destroy'],
  };
}

function createMockQuery(
  rows: unknown[],
  insertedRows: unknown[],
): QueryAdapter {
  const selectQuery = {
    select: () => selectQuery,
    orderBy: () => selectQuery,
    execute: () => Promise.resolve(rows),
  };
  const insertQuery = {
    values: (data: unknown | readonly unknown[]) => {
      if (Array.isArray(data)) {
        insertedRows.push(...data);
      } else {
        insertedRows.push(data);
      }

      return insertQuery;
    },
    execute: () => Promise.resolve({ insertedCount: insertedRows.length }),
    compile: () => ({ sql: '', parameters: [] }),
  };

  return {
    selectFrom: () => selectQuery,
    insertInto: () => insertQuery,
    updateTable: () => {
      throw new Error('Not implemented.');
    },
    deleteFrom: () => {
      throw new Error('Not implemented.');
    },
  } as unknown as QueryAdapter;
}

/**
 * The configuration the application under test loads instead of config.yml: test databases of its own, on the dialect
 * NOCOBASE_TEST_DB_DIALECT selects, dropped once the test's applications have closed.
 */
async function writeRuntimeTestConfig(
  directory: string,
  env: Readonly<Record<string, string | undefined>> = {},
  extra: Record<string, unknown> = {},
  reuseSchema = false,
): Promise<string> {
  const config = await createTestAppConfig({
    connections: ['main'],
    install: env.DB_MIGRATIONS_AUTO_RUN !== 'false',
    config: {
      auth: { secret: 'test-auth-secret-at-least-32-characters' },
      // Scheduled jobs keep their state beside the test database, not in the template's storage/, which
      // another suite may be using at the same time.
      jobs: {
        default: 'memory',
        backends: {
          memory: {
            adapter: 'memory',
            persistence: { path: path.join(directory, 'jobs') },
          },
        },
      },
      // Queue state files likewise stay beside the test database.
      queue: {
        default: 'memory',
        backends: {
          memory: {
            adapter: 'inMemory',
            persistence: { path: path.join(directory, 'queue') },
          },
        },
      },
      database: {
        connections: {
          main: {
            seeds: { autoRun: reuseSchema || env.DB_SEEDS_AUTO_RUN === 'true' },
          },
        },
      },
      ...extra,
    },
  });
  testConfigs.push(config);
  if (reuseSchema) await prepareDefaultSchema(config);
  return config.path;
}

// Routing and WebSocket cases share an installation snapshot. Apply migrations
// and seeds together so portal lifecycle hooks see the same plan as db apply.
// Server-backed databases and custom installation cases keep normal startup.
let defaultSchema: Buffer | undefined;
async function prepareDefaultSchema(config: TestAppConfig): Promise<void> {
  const connection = config.testDatabases.connectionConfig();
  if (!('filename' in connection) || typeof connection.filename !== 'string')
    return;
  if (defaultSchema) {
    writeFileSync(connection.filename, defaultSchema, { flag: 'wx' });
    return;
  }
  const scope = createStandaloneRuntimeScope({
    rootDir: path.resolve(import.meta.dirname, '../..'),
    configPath: config.path,
  });
  try {
    const app = createApp(await resolveAppRuntime(appRuntime, scope));
    try {
      app.registerProviders();
      const database = app.config.get<AppDatabaseConfig>('database')!;
      const main = database.connections.main;
      if (
        !main ||
        !('filename' in main) ||
        main.filename !== connection.filename
      )
        throw new Error('Expected the isolated test database.');
      const result = await runAppDatabaseTasks(database, {
        kind: ['migrations', 'seeds'],
        connection: 'main',
        paths: app.paths,
        contributions: app.databaseTaskContributions,
        runtimeConfig: app.config,
        container: app.container,
        database: () => app.container.resolve(databaseManagerToken),
      });
      if (!result.ok) throw new Error('Failed to prepare the test database.');
    } finally {
      await app.shutdown();
    }
  } finally {
    await scope.destroy();
  }
  defaultSchema = readFileSync(connection.filename);
}

function readRuntimeConfig(html: string): {
  config: Record<string, unknown>;
  public?: Record<string, unknown>;
} {
  const source =
    /<script id="nocobase-runtime-config" type="application\/json">(.*?)<\/script>/u.exec(
      html,
    )?.[1];
  if (!source) throw new Error('The page carries no client configuration.');
  return JSON.parse(source) as {
    config: Record<string, unknown>;
    public?: Record<string, unknown>;
  };
}

describe('isolated application test data', () => {
  const password = randomUUID();
  const start = (
    storage: string,
    mode?: string,
    origin = 'http://127.0.0.1:18275',
    database: Record<string, string> = {},
  ) =>
    createStandaloneServer({
      viteDevUrl: false,
      env: {
        ...database,
        APP_STORAGE_DIR: storage,
        APP_PUBLIC_ORIGIN: origin,
        APP_SERVER_PORT: '18275',
        INITIAL_ADMIN_EMAIL: 'admin@example.test',
        INITIAL_ADMIN_PASSWORD: password,
        AUTH_SECRET: randomUUID(),
        DB_MIGRATIONS_AUTO_RUN: 'true',
        ...(mode ? { APP_TEST_DATA: mode } : {}),
      },
    });
  it('leaves ordinary startup alone and rejects a nonlocal origin before seeding', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'template-fixtures-'));
    tempDirs.push(root);
    const storage = path.join(root, 'test-quality');
    const server = await start(storage);
    await server.close();
    await expect(
      start(storage, 'quality', 'https://example.test'),
    ).rejects.toThrow(/loopback/);
    expect(existsSync(path.join(storage, 'quality', 'manifest.json'))).toBe(
      false,
    );
    const db = new DatabaseSync(path.join(storage, 'database.sqlite'), {
      readOnly: true,
    });
    try {
      expect(db.prepare('SELECT count(*) AS n FROM user').get()?.n).toBe(1);
    } finally {
      db.close();
    }
  });

  it.each(['quality', 'perf'])(
    'requires a dedicated local PostgreSQL target for %s',
    (mode) => {
      const name = 'test_' + mode;
      const local = '127.0.0.1';
      expect(() => assertPostgresTarget(mode, local, name)).not.toThrow();
      for (const [host, database, schema] of [
        ['example.test', name, 'public'],
        [local, mode === 'perf' ? 'test_quality' : 'test_perf', 'public'],
        [local, name, 'other'],
      ])
        expect(() =>
          assertPostgresTarget(mode, host, database, schema),
        ).toThrow(/dedicated loopback PostgreSQL/);
    },
  );

  async function client(server: StandaloneServer) {
    return server.application.container
      .resolve(databaseManagerToken)
      .connection('main')
      .client<Knex>();
  }

  async function installSkill(
    storage: string,
    database?: Record<string, string>,
  ) {
    const server = await start(storage, undefined, undefined, database);
    try {
      const db = await client(server);
      const id = 'plugin-skill';
      if (await db('ag_skills').where({ id }).first()) return;
      const admin = await db('user')
        .where({ email: 'admin@example.test' })
        .first('id');
      const fields = {
        id,
        name: id,
        description: id,
        created_by_id: admin.id,
        created_at: dates.created_at,
      };
      await db('ag_skills').insert({
        ...fields,
        slug: id,
        updated_at: dates.updated_at,
      });
      await db('ag_skill_versions').insert({
        ...fields,
        skill_id: id,
        version: 1,
        content: id,
        manifest: '[]',
        content_hash: '0'.repeat(64),
      });
    } finally {
      await server.close();
    }
  }

  it('rejects existing departments before importing any fixture users', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'template-occupied-'));
    tempDirs.push(root);
    const storage = path.join(root, 'test-quality');
    const server = await start(storage);
    try {
      const db = await client(server);
      await db('departments').insert({
        id: '810001',
        name: 'Existing',
        sort: 1,
        ...dates,
      });
    } finally {
      await server.close();
    }
    await expect(start(storage, 'quality')).rejects.toThrow(
      /empty business tables: departments/,
    );
    expect(existsSync(path.join(storage, 'quality', 'manifest.json'))).toBe(
      false,
    );
    const check = await start(storage);
    try {
      const db = await client(check);
      expect(await db('user').pluck('email')).toEqual(['admin@example.test']);
      expect(await db('departments').pluck('name')).toEqual(['Existing']);
    } finally {
      await check.close();
    }
  });

  // Opt in only on a disposable local cluster with test_quality and test_perf.
  const port = process.env.TEST_DATA_POSTGRES_PORT;
  it.runIf(port).each(['quality', 'perf'])(
    'starts %s on dedicated PostgreSQL storage',
    async (mode) => {
      const root = mkdtempSync(path.join(tmpdir(), 'template-postgres-'));
      tempDirs.push(root);
      const storage = path.join(root, 'test-' + mode);
      const database = {
        DB_DIALECT: 'postgres',
        DB_HOST: '127.0.0.1',
        DB_PORT: port!,
        DB_DATABASE: 'test_' + mode,
        DB_USERNAME: process.env.POSTGRES_USER ?? 'postgres',
        DB_PASSWORD: process.env.POSTGRES_PASSWORD ?? '',
      };
      const directory = path.join(
        storage,
        mode === 'quality' ? 'quality' : 'performance',
      );
      await installSkill(storage, database);
      const seeded = await start(storage, mode, undefined, database);
      try {
        const db = await client(seeded);
        expect(
          await db('ag_skill_versions')
            .where({ skill_id: 'plugin-skill' })
            .first(),
        ).toBeTruthy();
      } finally {
        await seeded.close();
      }
      const file = path.join(directory, 'manifest.json');
      const original = readFileSync(file, 'utf8');
      const { bindings, missing } = JSON.parse(original);
      checkRoutes(bindings.values, missing);
      if (mode === 'perf')
        expect(
          JSON.parse(readFileSync(path.join(directory, 'params.json'), 'utf8')),
        ).toEqual({ params: bindings.values, paths: bindings.paths, missing });
      await (await start(storage, mode, undefined, database)).close();
      expect(readFileSync(file, 'utf8')).toBe(original);
      const other = mode === 'quality' ? 'perf' : 'quality';
      await expect(
        start(path.join(root, 'test-' + other), other, undefined, database),
      ).rejects.toThrow(/dedicated loopback PostgreSQL/);
    },
  );

  async function fixtureLogin(server: StandaloneServer) {
    const base =
      'http://127.0.0.1:18275' + server.application.publicBasePath + '/api';
    const login = await requestApp(server, base + '/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.test', password }),
    });
    expect(login.status).toBe(200);
    const cookie = login.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    return { base, cookie };
  }
  async function verifyPages(
    server: StandaloneServer,
    v: Record<string, string>,
    base: string,
    cookie: string,
  ) {
    const prefix = 'approvalFlows/' + v.approvalKey;
    const routes = [
      'agents/conversations/' + v.conversationId + '/messages',
      'agents/services',
      'settings/agents',
      'apiKeys/' + v.keyId,
      'systemApiKeys/' + v.identityId,
      'settings/agents/' + v.agentId,
      'agents/skills/' + v.skillId,
    ];
    if (v.documentId)
      routes.push(
        prefix + '/versions',
        prefix + '/deliveries',
        prefix + '/settings',
        prefix + '/initiators',
        'approvalFlows',
        prefix + '/overview',
        prefix + '/fields',
        prefix + '/versions/1',
        prefix + '/startForm',
        prefix + '/relationOptions?field=owner',
        'approvalFlows/documents/' + v.documentId,
      );
    if (v.fileId)
      routes.push(
        'approvalFlows/documents/' + v.documentId + '/files/' + v.fileId,
      );
    if (v.file)
      routes.push(
        'notifications/logs/' + v.logId,
        'notifications/kinds/' + v.kindId,
        'notifications/deliveries/' + v.deliveryId,
        'databaseExplorer/connections/' +
          v.connection +
          '/collections/' +
          v.collection,
        'config/appearance/assets/' + v.file,
        'agents/chatAttachments/' + v.attachmentId + '/content',
        'agents/skills/' + v.skillId + '/versions/1/file?path=' + v.path,
        'scheduler/schedules/' + v.scheduleId,
      );
    else {
      routes.push(
        'authorization/restrictionRules',
        'authorization/sharingRules',
        'settings/agents/usage',
      );
      if (v.accountId) routes.push('mail/messages?accountId=' + v.accountId);
      if (v.documentId)
        routes.push(
          'approvalFlows/tasks?box=pending',
          'approvalFlows/tasks?box=cc',
          'approvalFlows/tasks?box=done',
          'approvalFlows/documents/' + (Number(v.documentId) + 121),
        );
    }
    if (v.docId) routes.push('knowledge/docs/' + v.docId);
    for (const route of routes) {
      const response = await requestApp(server, base + '/' + route, {
        headers: { cookie },
      });
      if (
        route === 'settings/agents' ||
        route.endsWith('/messages') ||
        route.startsWith('approvalFlows/tasks?') ||
        route.startsWith('mail/messages?')
      ) {
        expect(await response.json()).toHaveProperty('data.0');
      }
      expect({ route, status: response.status }).toEqual({
        route,
        status: 200,
      });
    }
  }
  function checkRoutes(
    values: Record<string, string>,
    missing: Record<string, string>,
  ) {
    expect(values).toMatchObject({
      key: 'root',
      page: 1,
      departmentId: expect.any(String),
      userId: expect.any(String),
    });
    expect(values.jobTitleId).toBeTruthy();
    expect(missing.token).toBeTruthy();
    expect(missing.actionKey).toBeTruthy();
    if (values.userId === 'perf-1') {
      expect(values).toMatchObject({
        keyId: 'perf-personal-1',
        identityId: 'perf-service-1',
        conversationId: 'perf-chat-1',
        agentId: 'perf-agent-1',
        skillId: 'perf-skill-1',
      });
      for (const name of [
        ...Object.keys(values),
        '/settings/default-access/:key/edit',
      ])
        expect(missing[name]).toBeUndefined();
    }
  }

  it('resolves the performance user through both direct and descendant department membership', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'template-directory-'));
    tempDirs.push(root);
    const storage = path.join(root, 'test-perf');
    await installSkill(storage);
    const server = trackCloseable(await start(storage, 'perf'));
    const db = await client(server);
    expect(
      await db('ag_skill_versions').where({ skill_id: 'plugin-skill' }).first(),
    ).toBeTruthy();
    const read = (name: string) =>
      JSON.parse(readFileSync(path.join(storage, 'performance', name), 'utf8'));
    const { params, missing } = read('params.json');
    checkRoutes(params, missing);
    const manifest = read('manifest.json');
    expect(manifest.bindings.values).toEqual(params);
    expect(manifest.missing).toEqual(missing);
    expect(manifest.counts).toMatchObject({
      department_assignments: 10000,
      department_scope_entries: 100,
      department_job_titles: 30,
      ag_runs: 5000,
      ag_run_usage: 10000,
      authorization_permission_set_assignments: 10020,
      authorization_sharing_rules: 20,
      authorization_restriction_rules: 20,
      ag_agents: 21,
      ag_conversations: 50,
      ag_skill_versions: 30,
      apikey: 40,
      api_key_system_keys: 20,
      notification_in_app_items: 50000,
    });
    const { departmentId, userId } = params;
    expect(manifest.entities.department_assignments[0]).toMatchObject({
      departmentId,
      userId,
    });
    const { base, cookie } = await fixtureLogin(server);
    await verifyPages(server, params, base, cookie);
    const defaults = await requestApp(
      server,
      base + '/authorization/defaultAccess',
      { headers: { cookie } },
    );
    expect(await defaults.json()).toMatchObject({
      data: [{ key: params.key }],
    });
    for (const includeDescendants of [false, true]) {
      const query = new URLSearchParams({
        departmentId,
        userId,
        includeDescendants: String(includeDescendants),
      });
      const response = await requestApp(
        server,
        base + '/departments/members?' + query,
        { headers: { cookie } },
      );
      expect(await response.json()).toMatchObject({
        meta: { total: 1 },
        data: [
          {
            user: { id: userId },
            assignments: [
              { departmentId, jobTitleId: params.jobTitleId, isPrimary: true },
            ],
          },
        ],
      });
    }
  });

  it('reopens the quality dataset without duplicating users or exposing credentials', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'template-fixtures-'));
    tempDirs.push(root);
    const storage = path.join(root, 'test-quality');
    const manifest = path.join(storage, 'quality', 'manifest.json');
    const server = trackCloseable(await start(storage, 'quality'));
    const { base, cookie } = await fixtureLogin(server);
    const {
      bindings,
      identities,
      declarations,
      protected: records,
      missing,
    } = JSON.parse(readFileSync(manifest, 'utf8'));
    expect(bindings.paths['/settings/department/:page']).toEqual({
      page: 'members',
    });
    const admin = identities.find(
      (identity: { key: string }) => identity.key === 'admin',
    );
    const resources = server.application.container
      .resolve(authorizationToken)
      .resources.list();
    expect(admin.grants).toEqual(
      resources
        .flatMap(({ id, actions }) =>
          Object.keys(actions).map((action) => id + '/' + action),
        )
        .sort(),
    );
    for (const action of ['notification/read', 'notification/manage']) {
      expect(declarations).toContainEqual(expect.objectContaining({ action }));
      expect(admin.grants).toContain(action);
    }
    for (const record of records) {
      for (const marker of record.markers) {
        expect(JSON.stringify(bindings)).not.toContain(marker);
      }
      if (record.boundary !== 'personal' || !record.read.includes('admin'))
        continue;
      const response = await requestApp(
        server,
        base + record.readBack.slice('/api'.length),
        { headers: { cookie } },
      );
      expect(response.status).toBe(200);
      const content = await response.text();
      for (const marker of record.markers) expect(content).toContain(marker);
    }
    const list = await requestApp(
      server,
      base + '/users?page=' + bindings.values.page,
      { headers: { cookie } },
    );
    expect(list.status).toBe(200);
    await verifyPages(server, bindings.values, base, cookie);
    await server.close();
    const original = readFileSync(manifest, 'utf8');
    expect(original).not.toContain(password);
    checkRoutes(bindings.values, missing);
    // Each comes from a plugin the application may have enabled; without it the manifest says what is missing.
    for (const name of ['accountId', 'docId', 'documentId'])
      expect(bindings.values[name] ?? missing[name]).toBeTruthy();
    expect(JSON.parse(original)).toMatchObject({
      counts: { user: 5 },
      authentication: { password: { secretEnv: 'INITIAL_ADMIN_PASSWORD' } },
    });
    await (await start(storage, 'quality')).close();
    expect(readFileSync(manifest, 'utf8')).toBe(original);
    const db = new DatabaseSync(path.join(storage, 'database.sqlite'));
    try {
      expect(db.prepare('SELECT count(*) AS n FROM user').get()?.n).toBe(6);
      db.exec("UPDATE user SET id='other' WHERE id='quality-record'");
    } finally {
      db.close();
    }
    await expect(start(storage, 'quality')).rejects.toThrow(
      /empty business tables/,
    );
  });
});
