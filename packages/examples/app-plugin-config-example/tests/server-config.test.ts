// @vitest-environment node

import { randomBytes } from 'node:crypto';
import path from 'node:path';

import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationService,
} from '@nocobase/app-plugin-authorization';
import configPlugin, {
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server';
import {
  AppConfig,
  configStoreToken,
  defaultAppConfigs,
  defineAppConfig,
} from '@nocobase/app-server/config';
import {
  DatabaseProvider,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';
import {
  createStandaloneServer,
  type StandaloneServerOptions,
} from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
} from '@nocobase/app-server/runtime';
import {
  defineSecretsConfig,
  SecretsProvider,
} from '@nocobase/app-server/secrets';
import { createTestApp } from '@nocobase/app-testing/server';
import { ServiceProvider } from '@nocobase/service-provider';
import type { MiddlewareHandler } from 'hono';
import { describe, expect, it } from 'vitest';

import migration from '../database/migrations/202702010001_migrate_example_store.js';
import exampleServerPlugin, { exampleServiceToken } from '../server/index.js';

const PACKAGE_ROOT = path.resolve(import.meta.dirname, '..');

class StubAuthProvider extends ServiceProvider {
  public readonly name = 'stub-auth-provider';

  public override register(): void {
    const allow: MiddlewareHandler = async (_context, next) => {
      await next();
    };
    const authStub = {
      required: () => allow,
    } as unknown as Auth;
    const authzStub = {
      resources: { define: () => undefined },
      pages: { define: () => undefined },
      middleware: (): MiddlewareHandler => async (context, next) => {
        context.set('authz', {
          identity: { principal: { id: 'admin-1' } },
          can: async ({ action }: { action: string }) =>
            action === 'read' || context.req.header('x-test-role') !== 'reader',
          require: async () => undefined,
        });
        await next();
      },
    } as unknown as AuthorizationService;
    this.app.container.instance(authenticationToken, authStub);
    this.app.container.instance(authorizationToken, authzStub);
  }
}

// Zero-template registration: the host app does NOT list `example` under defaultConfigs.
// `defineServerPlugin({ config: { example: exampleConfig } })` provides it automatically.
const appRuntime = defineAppRuntime({
  plugins: defineServerPlugins([configPlugin, exampleServerPlugin]),
  routes: [],
  serviceProviders: [],
  createAppConfig: ({ configPath }) => new AppConfig().loadFile(configPath!),
  defaultConfigs: defaultAppConfigs({
    app: defineAppConfig(() => ({
      name: 'config-example-test',
      publicBasePath: '',
      internalBasePath: '',
      publicApiUrl: '/api',
    })),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
    secrets: defineSecretsConfig(),
  }),
});

function startTestServer(options: StandaloneServerOptions) {
  return createStandaloneServer({
    ...options,
    rootDir: PACKAGE_ROOT,
    paths: {
      ...options.paths,
      rootDir: PACKAGE_ROOT,
      databaseDir: path.join(PACKAGE_ROOT, 'tests', 'fixtures', 'database'),
    },
    appRuntime,
    async createServer(scope) {
      const runtime = await resolveAppRuntime(appRuntime, scope);
      const app = createAppFromRuntime(runtime);
      app.addServiceProviders([
        DatabaseProvider,
        SecretsProvider,
        StubAuthProvider,
      ]);
      app.addRuntimeContributions(runtime);
      return startApplicationInScope(scope, app);
    },
  });
}

describe('app-plugin-config-example zero-template server configuration', () => {
  it('enforces env > config file > plugin defaults, keeps secrets out of publicValues, and degrades cleanly without store', async () => {
    const fixture = await createTestApp({
      createServer: startTestServer,
      config: {
        example: {
          timeoutMs: 4_500,
          pageSize: 30,
          apiSecret: 'file-api-secret',
        },
      },
      server: {
        env: {
          SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
          APP_CONFIG_STORE: 'none',
          EXAMPLE_PAGE_SIZE: '12',
          EXAMPLE_API_SECRET: 'env-top-secret-key',
        },
      },
    });
    try {
      const { config, container } = fixture.application;
      expect(config.get('example.timeoutMs')).toBe(4_500);
      expect(config.get('example.pageSize')).toBe(12);
      expect(config.get('example.apiSecret')).toBe('env-top-secret-key');

      const pub = config.publicValues?.() ?? {};
      expect(pub).toMatchObject({
        example: { enabled: true, pageSize: 12 },
      });
      expect(JSON.stringify(pub)).not.toContain('env-top-secret-key');
      expect(JSON.stringify(pub)).not.toContain('apiSecret');

      const service = container.resolve(exampleServiceToken);
      expect(service.snapshot()).toMatchObject({
        enabled: true,
        pageSize: 12,
        timeoutMs: 4_500,
        hasApiSecret: true,
      });

      const getResponse = await fixture.request('/example/settings');
      expect(getResponse.status).toBe(200);
      const getBody = (await getResponse.json()) as {
        data: {
          revision: string;
          storeEnabled: boolean;
          storeName: string;
          items: { path: string; editable: boolean }[];
        };
      };
      expect(getBody.data.storeEnabled).toBe(false);
      expect(getBody.data.storeName).toBe('none');
      expect(getBody.data.items.every((item) => item.editable === false)).toBe(
        true,
      );

      const patchResponse = await fixture.request('/example/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: getBody.data.revision,
          pageSize: 25,
        }),
      });
      expect(patchResponse.status).toBe(400);
      expect(JSON.stringify(await patchResponse.json())).toContain(
        'CONFIG_STORE_DISABLED',
      );
    } finally {
      await fixture.close();
    }

    await expect(
      createTestApp({
        createServer: startTestServer,
        server: {
          env: {
            SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
            APP_CONFIG_STORE: 'none',
            EXAMPLE_PAGE_SIZE: '0',
          },
        },
      }),
    ).rejects.toThrow('pageSize');
  });

  it('applies live read-on-use updates via sectionSettings, manages providers, blocks referenced deletes, and runs store migrations', async () => {
    const fixture = await createTestApp({
      createServer: startTestServer,
      server: {
        env: {
          SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
          APP_CONFIG_STORE: 'database',
        },
      },
    });
    try {
      const { config, container } = fixture.application;
      const service = container.resolve(exampleServiceToken);

      const initialRes = await fixture.request('/example/settings');
      expect(initialRes.status).toBe(200);
      const initial = (await initialRes.json()) as {
        data: { revision: string; storeEnabled: boolean };
      };
      expect(initial.data.storeEnabled).toBe(true);

      const patchRes = await fixture.request('/example/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: initial.data.revision,
          pageSize: 3,
          apiSecret: 'super-secret-api-key',
        }),
      });
      expect(patchRes.status).toBe(200);
      const patched = (await patchRes.json()) as {
        data: {
          revision: string;
          takesEffect: string;
          items: { path: string; value: unknown }[];
        };
      };
      expect(patched.data.takesEffect).toBe('now');
      expect(
        patched.data.items.find((item) => item.path === 'example.apiSecret')
          ?.value,
      ).toBe('[redacted]');
      expect(service.snapshot()).toMatchObject({
        pageSize: 3,
        hasApiSecret: true,
      });

      const localRes = await fixture.request('/example/providers/primary', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: patched.data.revision,
          type: 'local',
          enabled: true,
          prefix: 'app_',
        }),
      });
      expect(localRes.status).toBe(200);
      const createdLocal = (await localRes.json()) as {
        data: {
          revision: string;
          providers: { name: string; variant?: string }[];
        };
      };
      expect(
        createdLocal.data.providers.map((provider) => [
          provider.name,
          provider.variant,
        ]),
      ).toEqual([['primary', 'local']]);

      const credentials = Array.from({ length: 3 }, () =>
        randomBytes(12).toString('hex'),
      );
      const origin = 'https://api.example.com:8443';
      const endpoint = `https://${credentials[0]}:${credentials[1]}@api.example.com:8443/items?token=${credentials[2]}`;
      const httpRes = await fixture.request('/example/providers/remote', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: createdLocal.data.revision,
          type: 'http',
          enabled: true,
          endpoint,
          apiKey: 'remote-secret-token',
        }),
      });
      expect(httpRes.status).toBe(200);
      const createdHttp = (await httpRes.json()) as {
        data: { revision: string };
      };
      expect(service.snapshot().activeProviders).toEqual(['primary', 'remote']);

      const readRes = await fixture.request('/example/settings');
      expect(readRes.status).toBe(200);
      const settings = (await readRes.json()) as {
        data: {
          revision: string;
          providers: { name: string; endpoint?: string }[];
        };
      };
      const readerRes = await fixture.request('/example/settings', {
        headers: { 'x-test-role': 'reader' },
      });
      expect(readerRes.status).toBe(200);
      const reader = (await readerRes.json()) as {
        data: { canManage: boolean };
      };
      expect(reader.data.canManage).toBe(false);
      for (const response of [createdHttp, settings, reader]) {
        expect(
          credentials.some((value) => JSON.stringify(response).includes(value)),
        ).toBe(false);
      }
      expect(
        settings.data.providers.find(({ name }) => name === 'remote')?.endpoint,
      ).toBe(origin);
      expect(settings.data.revision).toBe(createdHttp.data.revision);

      const refRes = await fixture.request('/example/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: settings.data.revision,
          defaultProvider: 'primary',
        }),
      });
      expect(refRes.status).toBe(200);
      expect(config.get('example.providers.remote.endpoint') === endpoint).toBe(
        true,
      );
      const withRef = (await refRes.json()) as { data: { revision: string } };

      const previewRes = await fixture.request('/example/preview', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: '' }),
      });
      expect(previewRes.status).toBe(200);
      const previewBody = (await previewRes.json()) as {
        data: { provider: string; items: unknown[]; totalMatched: number };
      };
      expect(previewBody.data.provider).toBe('primary');
      expect(previewBody.data.items).toHaveLength(3);
      expect(previewBody.data.totalMatched).toBeGreaterThan(3);

      const blockedDelete = await fixture.request(
        '/example/providers/primary',
        {
          method: 'DELETE',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ revision: withRef.data.revision }),
        },
      );
      expect(blockedDelete.status).toBe(400);
      expect(JSON.stringify(await blockedDelete.json())).toContain(
        'EXAMPLE_PROVIDER_IN_USE',
      );

      const clearRef = await fixture.request('/example/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: withRef.data.revision,
          defaultProvider: null,
        }),
      });
      expect(clearRef.status).toBe(200);
      const cleared = (await clearRef.json()) as { data: { revision: string } };

      const deleteRes = await fixture.request('/example/providers/primary', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ revision: cleared.data.revision }),
      });
      expect(deleteRes.status).toBe(200);
      expect(service.snapshot().activeProviders).toEqual(['remote']);

      const store = container.resolve(configStoreToken);
      await fixture.connection.transaction(async ({ query }) => {
        const ctx = {
          builder: fixture.connection.builder,
          query,
          container,
        };
        await seedConfigStoreEntries(ctx, [
          { path: 'example.limit', value: 45 },
          {
            path: 'example.apiSecret',
            value: 'migrated-secret',
            secret: true,
          },
        ]);
        await query
          .deleteFrom('configEntries')
          .where('path', '=', 'example.pageSize')
          .execute();
        await migration.up(ctx);
      });
      const stored = await store.read();
      expect(stored.entries['example.pageSize']).toBe(45);
      expect(stored.entries['example.limit']).toBeUndefined();
      expect(stored.entries['example.apiSecret']).toBe('super-secret-api-key');
      await config.reload?.();
      expect(config.get('example.pageSize')).toBe(45);
    } finally {
      await fixture.close();
    }
  });
});
