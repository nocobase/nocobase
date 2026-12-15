import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  configNodeStatusReaderToken,
  configNotifierRegistryToken,
  configNotifierToken,
  configStoreRegistryToken,
  configStoreToken,
  restartOrchestratorToken,
  summarizeConfigNodes,
  type ConfigChangeListener,
  type ConfigNodeStatus,
  type RestartOrchestrator,
} from '@nocobase/app-server/config';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  ConfigStoreUnavailableError,
  ConfigStoreError,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import type { AppRestartOrchestrator } from '@nocobase/app-server/runtime';
import {
  ApiError,
  apiErrorHandler,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer, ServiceProvider } from '@nocobase/service-provider';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { Hono } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { configAccess } from '../../shared/access.js';
import { configSyncToken } from '../../server/tokens.js';
import configRoutes from '../../server/routes/config.js';
import { start } from '../helpers/app.js';

type Identity = 'anonymous' | 'none' | 'read' | 'update';

const secret = 'test-fixture-value';
const secretsKeys = `1:${randomBytes(32).toString('hex')}`;
const cleanups: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** A notifier adapter whose instances in this process all reach each other, as a shared broker would. */
const bus = new Set<ConfigChangeListener>();
class SharedBusProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'test/shared-bus';
  public override register(): void {
    this.app.container.resolve(configNotifierRegistryToken).register(
      'testBus',
      () => {
        const own = new Set<ConfigChangeListener>();
        return {
          async publish(event) {
            for (const listener of [...bus]) await listener(event);
          },
          subscribe(listener) {
            own.add(listener);
            bus.add(listener);
            return () => {
              own.delete(listener);
              bus.delete(listener);
            };
          },
          shutdown() {
            for (const listener of own) bus.delete(listener);
            return Promise.resolve();
          },
        };
      },
      { sharing: 'shared' },
    );
  }
}

/** A custom store registered through `configStoreRegistryToken` without a node-status reader. */
class CustomStoreProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'test/custom-store';
  public override register(): void {
    let version = 0;
    let snapshot: ConfigStoreSnapshot = { revision: 'c-0', entries: {} };
    this.app.container
      .resolve(configStoreRegistryToken)
      .register('custom', () => ({
        name: 'custom',
        shared: false,
        read: () => Promise.resolve(snapshot),
        write(changes, options) {
          if (options.expectedRevision !== snapshot.revision)
            return Promise.reject(new ConfigRevisionConflictError());
          version += 1;
          snapshot = {
            revision: `c-${version}`,
            entries: applyConfigStoreChanges(snapshot.entries, changes),
          };
          return Promise.resolve(snapshot);
        },
      }));
  }
}

/** A custom store that pairs its own `createNodeStatusReader`, bound when active without colliding with database. */
class CustomStoreWithNodesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'test/custom-store-with-nodes';
  public override register(): void {
    let version = 0;
    let snapshot: ConfigStoreSnapshot = { revision: 'r-0', entries: {} };
    const nodes = (): readonly ConfigNodeStatus[] => [
      {
        nodeId: 'remote-node-1',
        startedAt: new Date().toISOString(),
        heartbeatAt: new Date().toISOString(),
        storeRevision: snapshot.revision,
        deploymentRevision: 'dep-1',
        envRevision: 'env-1',
        pendingRestart: [],
        pendingRestartAll: [],
        errors: [],
      },
    ];
    this.app.container.resolve(configStoreRegistryToken).register(
      'customWithNodes',
      () => ({
        name: 'customWithNodes',
        shared: true,
        read: () => Promise.resolve(snapshot),
        write(changes, options) {
          if (options.expectedRevision !== snapshot.revision)
            return Promise.reject(new ConfigRevisionConflictError());
          version += 1;
          snapshot = {
            revision: `r-${version}`,
            entries: applyConfigStoreChanges(snapshot.entries, changes),
          };
          return Promise.resolve(snapshot);
        },
      }),
      {
        createNodeStatusReader: () => ({
          storeRevision: () => Promise.resolve(snapshot.revision),
          nodes: () => Promise.resolve(nodes()),
        }),
      },
    );
  }
}

async function application(
  options: {
    readonly env?: Record<string, string>;
    readonly adapter?: string;
    readonly providers?: Parameters<typeof start>[1];
    readonly restartOrchestrator?: AppRestartOrchestrator;
  } = {},
): Promise<TestApp> {
  const env = { SECRETS_KEYS: secretsKeys, ...options.env };
  const fixture = await createTestApp({
    createServer: (server) =>
      start(
        server,
        options.providers ?? [],
        options.restartOrchestrator
          ? { restartOrchestrator: options.restartOrchestrator }
          : undefined,
      ),
    server: { env },
    config: {
      config: {
        store: { type: 'database' },
        notifier: { adapter: options.adapter ?? 'inProcess' },
        sync: { pollIntervalMs: 0 },
      },
    },
  });
  cleanups.push(() => fixture.close());
  return fixture;
}

/** The test application started with `database.default: none`, as an application without a database runs. */
async function withoutDatabase(env: Record<string, string>) {
  const directory = mkdtempSync(path.join(tmpdir(), 'config-no-database-'));
  cleanups.push(() => rm(directory, { recursive: true, force: true }));
  const configPath = path.join(directory, 'config.yml');
  writeFileSync(configPath, 'database:\n  default: none\n');
  const server = await start({
    configPath,
    env: {
      SECRETS_KEYS: secretsKeys,
      APP_STORAGE_DIR: path.join(directory, 'storage'),
      ...env,
    },
    viteDevUrl: false,
  });
  cleanups.push(() => server.close());
  return server;
}

/**
 * The configuration routes of `fixture`, behind stand-ins for authentication and authorization, with the node status
 * service the application registered. Without `sync` that service is left out.
 */
async function routerFor(
  fixture: Pick<TestApp, 'application'>,
  identity: () => Identity,
  { sync = true }: { readonly sync?: boolean } = {},
) {
  const required = vi.fn();
  const container = new ServiceContainer();
  container.singleton(authenticationToken, () => ({
    required:
      () =>
      async (
        context: { json: (body: unknown, status: number) => unknown },
        next: () => Promise<void>,
      ) => {
        if (identity() === 'anonymous')
          return context.json({ code: 'UNAUTHENTICATED' }, 401);
        await next();
        return undefined;
      },
  }));
  const allowed = (access: { action: string }) =>
    identity() === 'update' ||
    (identity() === 'read' && access.action === 'read');
  container.singleton(authorizationToken, () => ({
    middleware:
      () =>
      async (
        context: { set: (key: string, value: unknown) => void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          identity: { principal: { type: 'user', id: 'admin-1' } },
          can: (access: { action: string }) => Promise.resolve(allowed(access)),
          require: (access: { action: string }) => {
            required(access);
            if (!allowed(access))
              throw new ApiError({
                status: 'PERMISSION_DENIED',
                reason: 'AUTHORIZATION_DENIED',
                domain: 'authorization',
                message: 'Denied.',
              });
            return Promise.resolve();
          },
        });
        await next();
      },
  }));
  if (fixture.application.container.has(secretsServiceToken))
    container.instance(
      secretsServiceToken,
      fixture.application.container.resolve(secretsServiceToken),
    );
  if (sync && fixture.application.container.has(configSyncToken))
    container.instance(
      configSyncToken,
      fixture.application.container.resolve(configSyncToken),
    );
  if (sync && fixture.application.container.has(configNodeStatusReaderToken))
    container.instance(
      configNodeStatusReaderToken,
      fixture.application.container.resolve(configNodeStatusReaderToken),
    );
  if (fixture.application.container.has(configNotifierToken))
    container.instance(
      configNotifierToken,
      fixture.application.container.resolve(configNotifierToken),
    );
  container.instance(
    configStoreRegistryToken,
    fixture.application.container.resolve(configStoreRegistryToken),
  );
  const router = await configRoutes.createRouter({
    container,
    config: fixture.application.config,
  } as unknown as AppPluginApplication);
  const call = async (
    method: string,
    url: string,
    body?: unknown,
  ): Promise<{ status: number; body: any }> => {
    const routes = url.startsWith('/settings')
      ? settingsRoutes(fixture.application)
      : router;
    const response = await routes.request(url, {
      method,
      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { 'content-type': 'application/json' },
          }),
    });
    return { status: response.status, body: await response.json() };
  };
  return { router, required, call };
}

/** Routes a plugin would serve for its own settings, built on nothing but `app.config`. */
function settingsRoutes({ config }: TestApp['application']): Hono {
  return new Hono()
    .onError(async (error, context) =>
      apiErrorHandler((await config.toApiError!(error)) ?? error, context),
    )
    .patch('/settings', async (context) => {
      const { changes, ...options } = await context.req.json();
      const result = await config.update!(changes, {
        ...options,
        actor: 'admin-1',
      });
      return context.json({ data: result });
    })
    .post('/settings/restart', async (context) =>
      context.json(
        { data: await config.requestRestart!(await context.req.json()) },
        202,
      ),
    );
}

describe('configuration API', () => {
  it('seals named entries by leaf, preserves masked secrets and cascades a variant replacement and reset', async () => {
    const fixture = await application();
    const { call } = await routerFor(fixture, () => 'update');
    const audit = vi.fn();
    fixture.application.config.setRuntimeHooks!({ audit });
    const root = 'mailers.system';
    const smtp = {
      provider: 'smtp',
      host: 'test',
      port: 25,
      auth: { user: 'ops', pass: secret },
    };
    const patch = async (
      expectedRevision: string,
      changes: unknown[],
      dryRun = false,
    ) => {
      const response = await call('PATCH', '/settings', {
        expectedRevision,
        changes,
        dryRun,
      });
      expect(JSON.stringify(response.body)).not.toContain(secret);
      return response;
    };
    const create = [{ op: 'set', path: root, value: smtp }];
    const rows = () =>
      fixture.connection.query
        .selectFrom('configEntries')
        .select(['path', 'value', 'sealedValue'])
        .execute<{
          path: string;
          value: unknown;
          sealedValue: string | null;
        }>();
    expect((await patch('0', create, true)).body.data).toMatchObject({
      revision: '0',
      takesEffect: 'restart',
      pendingRestartAll: [],
    });
    expect(await rows()).toEqual([]);
    expect((await patch('0', create)).status).toBe(200);
    const password = (await rows()).find(
      (row) => row.path === root + '.auth.pass',
    );
    expect(password).toMatchObject({
      value: null,
      sealedValue: expect.any(String),
    });
    expect(JSON.stringify(await call('GET', '/config'))).not.toContain(secret);
    expect(
      (
        await patch('1', [
          {
            op: 'set',
            path: root,
            value: {
              ...smtp,
              port: 465,
              auth: { user: 'ops', pass: '[redacted]' },
            },
          },
        ])
      ).body.data.changed,
    ).toEqual([root + '.port']);
    expect(await rows()).toContainEqual(password);
    expect(
      (
        await patch('2', [
          { op: 'set', path: root + '.provider', value: 'resend' },
        ])
      ).body.error.metadata.paths,
    ).toMatchObject([{ reason: 'variantKey' }]);
    expect(
      (await patch('2', [{ op: 'set', path: 'feature.label', value: smtp }]))
        .body.error.reason,
    ).toBe('CONFIG_VALUE_NOT_LEAF');
    expect(
      (
        await patch('2', [
          {
            op: 'set',
            path: root,
            value: {
              provider: 'resend',
              from: 'ops@example.org',
              apiKey: secret,
            },
          },
        ])
      ).status,
    ).toBe(200);
    expect((await rows()).map((row) => row.path).sort()).toEqual([
      'mailers.system.apiKey',
      'mailers.system.from',
      'mailers.system.provider',
    ]);
    expect(await rows()).toContainEqual({
      path: 'mailers.system.apiKey',
      value: null,
      sealedValue: expect.any(String),
    });
    expect((await patch('3', [{ op: 'unset', path: root }])).status).toBe(200);
    expect(await rows()).toEqual([]);
    expect(JSON.stringify(audit.mock.calls)).not.toContain(secret);
  });

  it('refuses even a preview of a credential without sealing keys', async () => {
    const fixture = await application({ env: { SECRETS_KEYS: '' } });
    const { call } = await routerFor(fixture, () => 'update');
    expect((await call('GET', '/config')).body.meta.status.store.sealed).toBe(
      false,
    );
    const response = await call('PATCH', '/settings', {
      expectedRevision: '0',
      dryRun: true,
      changes: [
        {
          op: 'set',
          path: 'mailers.ops',
          value: {
            provider: 'resend',
            from: 'ops@example.org',
            apiKey: secret,
          },
        },
      ],
    });
    expect(response.body.error.reason).toBe(
      'CONFIG_SECRET_REQUIRES_SEALED_STORE',
    );
    expect(JSON.stringify(response.body)).not.toContain(secret);
  });

  it('lists items with sources, defaults and permissions, and refuses callers without a grant', async () => {
    let identity: Identity = 'update';
    const fixture = await application({
      env: { APP_FEATURE_LEVEL: 'warn' },
    });
    const { call, required } = await routerFor(fixture, () => identity);

    const write = await call('PATCH', '/settings', {
      expectedRevision: '0',
      changes: [
        { op: 'set', path: 'feature.label', value: 'stored' },
        { op: 'set', path: 'feature.key', value: secret },
        { op: 'set', path: 'feature.level', value: 'debug' },
      ],
    });
    expect(write).toMatchObject({
      status: 200,
      body: {
        data: {
          revision: '1',
          changed: ['feature.label', 'feature.key', 'feature.level'],
          takesEffect: 'shadowed',
          shadowed: [{ path: 'feature.level', variable: 'APP_FEATURE_LEVEL' }],
          hint: expect.stringContaining('APP_FEATURE_LEVEL'),
        },
      },
    });
    expect(JSON.stringify(write.body)).not.toContain(secret);

    const list = await call('GET', '/config?section=feature');
    expect(list.status).toBe(200);
    expect(JSON.stringify(list.body)).not.toContain(secret);
    const items = Object.fromEntries(
      (list.body.data as { path: string }[]).map((item) => [item.path, item]),
    );
    expect(list.body.meta).toMatchObject({
      total: 3,
      revision: { store: '1', deployment: expect.any(String) },
      status: { store: { name: 'database', sealed: true } },
      sections: expect.arrayContaining([
        { section: 'database', bootstrap: true },
        { section: 'mailers', bootstrap: false },
      ]),
      namedEntries: expect.arrayContaining([
        expect.objectContaining({
          path: 'mailers',
          writable: true,
          reserved: ['default'],
          variants: expect.objectContaining({
            smtp: {
              hasSecret: true,
              fields: expect.arrayContaining([
                expect.objectContaining({ path: 'auth.pass', secret: true }),
              ]),
            },
          }),
        }),
        expect.objectContaining({
          path: 'database.connections',
          writable: false,
          readonlyReason: 'bootstrap',
        }),
      ]),
    });
    // A restart setting keeps its running value until the restart.
    expect(fixture.application.config.get('feature.label')).toBe('deployment');
    expect(items['feature.label']).toMatchObject({
      value: 'deployment',
      pendingValue: 'stored',
      source: 'store',
      baseValue: 'deployment',
      baseSource: { source: 'defaults' },
      status: 'pendingRestart',
      actions: ['set', 'reset'],
      editable: true,
    });
    expect(items['feature.key']).toMatchObject({
      value: '[redacted]',
      secret: true,
    });
    expect(items['feature.level']).toMatchObject({
      value: 'warn',
      source: 'env',
      variable: 'APP_FEATURE_LEVEL',
      storeValue: 'debug',
      shadowedBy: 'APP_FEATURE_LEVEL',
      status: 'lockedByEnv',
      readonlyReason: 'shadowedByEnv',
      editable: false,
      actions: ['set', 'reset'],
    });
    const filtered = await call(
      'GET',
      '/config?path=feature.level&path=feature.key&status=lockedByEnv',
    );
    expect(filtered.body.meta.total).toBe(1);
    expect(required).toHaveBeenCalledWith(configAccess('read'));

    identity = 'read';
    // Without update permission the permission is the reason for every item, whatever else would also stop a write.
    const readOnly = await call('GET', '/config?section=feature');
    expect(readOnly.body.data).toHaveLength(3);
    for (const group of readOnly.body.meta.namedEntries)
      expect(group).toMatchObject({
        writable: false,
        readonlyReason: 'noPermission',
      });
    for (const item of readOnly.body.data)
      expect(item).toMatchObject({
        editable: false,
        readonlyReason: 'noPermission',
        actions: [],
      });
    identity = 'none';
    expect((await call('GET', '/config')).status).toBe(403);
    identity = 'anonymous';
    expect((await call('GET', '/config')).status).toBe(401);
  });

  it('previews without writing, keeps redacted secrets, maps refusals and conflicts', async () => {
    const fixture = await application({
      env: { APP_CONFIG_STORE: 'database' },
    });
    const { call } = await routerFor(fixture, () => 'update');
    const audit = vi.fn();
    fixture.application.config.setRuntimeHooks!({ audit });

    const preview = await call('PATCH', '/settings', {
      expectedRevision: '0',
      dryRun: true,
      changes: [{ op: 'set', path: 'feature.level', value: 'debug' }],
    });
    expect(preview.body.data).toMatchObject({
      dryRun: true,
      revision: '0',
      takesEffect: 'now',
      changed: ['feature.level'],
    });
    expect(fixture.application.config.get('feature.level')).toBe('info');
    expect(audit).not.toHaveBeenCalled();

    const live = await call('PATCH', '/settings', {
      expectedRevision: '0',
      changes: [
        { op: 'set', path: 'feature.level', value: 'debug' },
        { op: 'set', path: 'feature.key', value: secret },
      ],
    });
    expect(live.body.data).toMatchObject({
      revision: '1',
      applied: ['feature.level'],
      takesEffect: 'restart',
    });
    expect(fixture.application.config.get('feature.level')).toBe('debug');
    expect(audit).toHaveBeenCalledWith({
      action: 'update',
      paths: ['feature.level', 'feature.key'],
      actor: 'admin-1',
      metadata: {
        ops: { 'feature.level': 'set', 'feature.key': 'set' },
        revision: { before: '0', after: '1' },
      },
    });
    expect(JSON.stringify(audit.mock.calls)).not.toContain(secret);

    // The second write based on the same revision loses.
    const stale = await call('PATCH', '/settings', {
      expectedRevision: '0',
      changes: [{ op: 'set', path: 'feature.level', value: 'warn' }],
    });
    expect(stale).toMatchObject({
      status: 409,
      body: {
        error: {
          reason: 'CONFIG_REVISION_CONFLICT',
          domain: 'config',
          metadata: { current: '1' },
        },
      },
    });
    const unchanged = await call('PATCH', '/settings', {
      expectedRevision: '1',
      changes: [
        { op: 'set', path: 'feature.key', value: '[redacted]' },
        { op: 'set', path: 'feature.level', value: 'debug' },
      ],
    });
    expect(unchanged.body.data).toMatchObject({
      changed: [],
      revision: '1',
    });
    expect(audit).toHaveBeenCalledTimes(1);
    const refused = await call('PATCH', '/settings', {
      expectedRevision: '1',
      changes: [{ op: 'set', path: 'secrets.keys', value: 'x' }],
    });
    expect(refused).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'CONFIG_PATH_NOT_WRITABLE',
          metadata: { paths: [{ path: 'secrets' }] },
        },
      },
    });
    const invalid = await call('PATCH', '/settings', {
      expectedRevision: '1',
      changes: [{ op: 'set', path: 'feature.level', value: 'loud' }],
    });
    expect(invalid).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'CONFIG_INVALID',
          metadata: {
            paths: [
              {
                path: 'feature.level',
                reason: 'invalid',
                message: 'Use info or debug. Key: [redacted]',
                fix: 'Set feature.level to info. Key: [redacted]',
              },
            ],
          },
        },
      },
    });
    expect(audit).toHaveBeenCalledTimes(1);
    const mismatch = await call('PATCH', '/settings', {
      expectedRevision: '1',
      changes: [{ op: 'set', path: 'feature.level', value: 3 }],
    });
    expect(mismatch).toMatchObject({
      status: 400,
      body: { error: { reason: 'CONFIG_TYPE_MISMATCH' } },
    });
  });

  it('reports each masked path refusal once in the response and hint', async () => {
    const fixture = await application({
      env: { APP_CONFIG_STORE: 'custom' },
      providers: [CustomStoreProvider],
    });
    const { call } = await routerFor(fixture, () => 'update');
    const store = fixture.application.container.resolve(configStoreToken);
    vi.spyOn(store, 'read').mockRejectedValueOnce(
      new ConfigStoreError('CONFIG_PATH_NOT_WRITABLE', 'Write refused.', [
        { path: 'feature.apiKeys.private-fixture-one', reason: 'locked' },
        { path: 'feature.apiKeys.private-fixture-two', reason: 'locked' },
      ]),
    );
    const failed = await call('PATCH', '/settings', {
      expectedRevision: 'c-0',
      changes: [{ op: 'set', path: 'feature.level', value: 'debug' }],
    });
    expect(failed).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'CONFIG_PATH_NOT_WRITABLE',
          metadata: {
            paths: [
              {
                path: 'feature.apiKeys',
                reason: 'locked',
                readonlyReason: 'locked',
              },
            ],
          },
        },
      },
    });
    const serialized = JSON.stringify(failed.body);
    expect(serialized).not.toContain('private-fixture');
    expect(serialized.match(/feature\.apiKeys/gu)).toHaveLength(2);
  });

  it('reports the selected external store when a write cannot reach it', async () => {
    const fixture = await application({
      env: { APP_CONFIG_STORE: 'custom' },
      providers: [CustomStoreProvider],
    });
    const { call } = await routerFor(fixture, () => 'update');
    const store = fixture.application.container.resolve(configStoreToken);
    vi.spyOn(store, 'read').mockRejectedValueOnce(
      new ConfigStoreUnavailableError('private backend diagnostic'),
    );
    const failed = await call('PATCH', '/settings', {
      expectedRevision: 'c-0',
      changes: [{ op: 'set', path: 'feature.level', value: 'debug' }],
    });
    expect(failed).toMatchObject({
      status: 503,
      body: {
        error: {
          reason: 'CONFIG_STORE_UNAVAILABLE',
          metadata: {
            hint: 'Check the "custom" configuration store connection. To edit config.yml offline, use nocobase config set --target file.',
          },
        },
      },
    });
    expect(JSON.stringify(failed.body)).not.toMatch(
      /db apply|database|private backend diagnostic/u,
    );
  });

  it('restarts through a registered orchestrator only when something waits', async () => {
    const fixture = await application();
    const { call } = await routerFor(fixture, () => 'update');
    expect(
      await call('POST', '/settings/restart', { scope: 'auto' }),
    ).toMatchObject({
      status: 400,
      body: { error: { reason: 'CONFIG_RESTART_UNAVAILABLE' } },
    });
    const orchestrator: RestartOrchestrator = { restart: vi.fn() };
    fixture.application.container.instance(
      restartOrchestratorToken,
      orchestrator,
    );
    expect(
      await call('POST', '/settings/restart', { scope: 'auto' }),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'CONFIG_RESTART_NOT_NEEDED' } },
    });
    await call('PATCH', '/settings', {
      expectedRevision: '0',
      changes: [{ op: 'set', path: 'feature.label', value: 'next' }],
    });
    const status = await call('GET', '/config/status');
    expect(status.body.data).toMatchObject({
      storeRevision: '1',
      nodes: { total: 1, online: 1, applied: 1, pendingRestart: 1 },
      items: [{ pendingRestart: ['feature.label'] }],
    });
    const restart = await call('POST', '/settings/restart', { scope: 'auto' });
    expect(restart).toMatchObject({
      status: 202,
      body: { data: { scope: 'rolling', paths: ['feature.label'] } },
    });
    expect(orchestrator.restart).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'rolling', paths: ['feature.label'] }),
    );
  });

  it('wires scope.restartOrchestrator from the Host into app.config.requestRestart()', async () => {
    const restart = vi.fn(async () => ({ accepted: true as const }));
    const fixture = await application({
      restartOrchestrator: { restart },
    });
    const { call } = await routerFor(fixture, () => 'update');
    await call('PATCH', '/settings', {
      expectedRevision: '0',
      changes: [{ op: 'set', path: 'feature.label', value: 'hosted-next' }],
    });
    const response = await call('POST', '/settings/restart', { scope: 'auto' });
    expect(response).toMatchObject({
      status: 202,
      body: { data: { scope: 'rolling', paths: ['feature.label'] } },
    });
    expect(restart).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'rolling', paths: ['feature.label'] }),
    );
  });

  it.each([
    { store: 'custom', sync: true, database: undefined },
    { store: 'none', sync: true, database: undefined },
    { store: 'database', sync: false, database: undefined },
    { store: 'database', sync: true, database: 'none' as const },
  ])(
    'serves the $store store without node status (node service: $sync, database: $database) and restarts this instance',
    async ({ store, sync, database }) => {
      const env = { APP_CONFIG_STORE: store };
      const fixture = database
        ? await withoutDatabase(env)
        : await application({
            env,
            providers: store === 'custom' ? [CustomStoreProvider] : [],
          });
      if (database)
        expect(fixture.application.container.has(configSyncToken)).toBe(false);
      const { call } = await routerFor(fixture, () => 'update', {
        sync,
      });
      const list = await call('GET', '/config');
      expect(list.status).toBe(200);
      expect(await call('GET', '/config/status')).toMatchObject({
        status: 400,
        body: { error: { reason: 'CONFIG_NODE_STATUS_UNAVAILABLE' } },
      });
      const orchestrator: RestartOrchestrator = { restart: vi.fn() };
      fixture.application.container.instance(
        restartOrchestratorToken,
        orchestrator,
      );
      expect(
        await call('POST', '/settings/restart', { scope: 'auto', force: true }),
      ).toMatchObject({ status: 202, body: { data: { scope: 'rolling' } } });
      if (store !== 'custom') return;
      // A conflict reports the custom store's own revision, not the database's.
      const revision = list.body.meta.revision.store as string;
      const write = await call('PATCH', '/settings', {
        expectedRevision: revision,
        changes: [{ op: 'set', path: 'feature.label', value: 'next' }],
      });
      expect(write.status).toBe(200);
      expect(
        await call('PATCH', '/settings', {
          expectedRevision: revision,
          changes: [{ op: 'set', path: 'feature.label', value: 'again' }],
        }),
      ).toMatchObject({
        status: 409,
        body: { error: { metadata: { current: write.body.data.revision } } },
      });
      expect(write.body.data.revision).not.toBe('1');
    },
  );

  it('serves GET /config/status from a custom store that pairs its own node-status reader', async () => {
    const fixture = await application({
      env: { APP_CONFIG_STORE: 'customWithNodes' },
      providers: [CustomStoreWithNodesProvider],
    });
    const { call } = await routerFor(fixture, () => 'update');
    const list = await call('GET', '/config');
    expect(list.status).toBe(200);
    expect(list.body.meta.status.store).toEqual({
      name: 'customWithNodes',
      shared: true,
      sealed: true,
    });
    const write = await call('PATCH', '/settings', {
      expectedRevision: 'r-0',
      changes: [{ op: 'set', path: 'feature.label', value: 'remote-next' }],
    });
    expect(write.status).toBe(200);
    expect(write.body.data.revision).toBe('r-1');
    const status = await call('GET', '/config/status');
    expect(status).toMatchObject({
      status: 200,
      body: {
        data: {
          storeRevision: 'r-1',
          nodes: { total: 1, online: 1, applied: 1 },
          items: [
            expect.objectContaining({
              nodeId: 'remote-node-1',
              storeRevision: 'r-1',
            }),
          ],
        },
      },
    });
  });

  it('ignores offline nodes when restarting and isolates custom backends even if store.name is database', async () => {
    const staleAt = new Date(Date.now() - 10 * 60_000).toISOString();
    const freshAt = new Date().toISOString();
    const nodes: ConfigNodeStatus[] = [
      {
        nodeId: 'offline-node',
        startedAt: staleAt,
        heartbeatAt: staleAt,
        storeRevision: 's-0',
        deploymentRevision: 'dep-1',
        envRevision: 'env-1',
        pendingRestart: [],
        pendingRestartAll: ['feature.label'],
        errors: [],
      },
      {
        nodeId: 'online-node',
        startedAt: freshAt,
        heartbeatAt: freshAt,
        storeRevision: 's-0',
        deploymentRevision: 'dep-1',
        envRevision: 'env-1',
        pendingRestart: [],
        pendingRestartAll: [],
        errors: [],
      },
    ];
    let failStoreRevision = false;
    class SpoofedNameStoreProvider extends ServiceProvider<AppPluginApplication> {
      public readonly name: string = 'test/spoofed-name-store';
      public override register(): void {
        let snapshot: ConfigStoreSnapshot = { revision: 's-0', entries: {} };
        this.app.container.resolve(configStoreRegistryToken).register(
          'external',
          () => ({
            // Intentionally report name: 'database' under a different registry key to verify SQL sync is not activated.
            name: 'database',
            shared: true,
            read: () => Promise.resolve(snapshot),
            write(changes, options) {
              if (options.expectedRevision !== snapshot.revision)
                return Promise.reject(new ConfigRevisionConflictError());
              snapshot = {
                revision: 's-1',
                entries: applyConfigStoreChanges(snapshot.entries, changes),
              };
              return Promise.resolve(snapshot);
            },
          }),
          {
            createNodeStatusReader: () => ({
              storeRevision: () =>
                failStoreRevision
                  ? Promise.reject(new Error('revision lookup unavailable'))
                  : Promise.resolve(snapshot.revision),
              nodes: () => Promise.resolve(nodes),
            }),
          },
        );
      }
    }
    const fixture = await application({
      env: { APP_CONFIG_STORE: 'external' },
      providers: [SpoofedNameStoreProvider],
    });
    expect(fixture.application.container.has(configSyncToken)).toBe(false);
    const { call } = await routerFor(fixture, () => 'update');
    const status = await call('GET', '/config/status');
    expect(status).toMatchObject({
      status: 200,
      body: {
        data: {
          storeRevision: 's-0',
          nodes: { total: 2, online: 1 },
          items: expect.arrayContaining([
            expect.objectContaining({ nodeId: 'offline-node', online: false }),
            expect.objectContaining({ nodeId: 'online-node', online: true }),
          ]),
        },
      },
    });
    const orchestrator: RestartOrchestrator = { restart: vi.fn() };
    fixture.application.container.instance(
      restartOrchestratorToken,
      orchestrator,
    );
    // A restart only needs online nodes' pending restart sets, not storeRevision().
    failStoreRevision = true;
    // An offline node's pendingRestartAll must not escalate auto restart to scope: 'all'.
    const restart = await call('POST', '/settings/restart', {
      scope: 'auto',
      force: true,
    });
    expect(restart).toMatchObject({
      status: 202,
      body: { data: { scope: 'rolling' } },
    });
    expect(orchestrator.restart).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'rolling' }),
    );
    // Once an online node waits for restartAll, auto restart escalates to scope: 'all'.
    nodes[1] = { ...nodes[1]!, pendingRestartAll: ['feature.label'] };
    const allRestart = await call('POST', '/settings/restart', {
      scope: 'auto',
    });
    expect(allRestart).toMatchObject({
      status: 202,
      body: { data: { scope: 'all', paths: ['feature.label'] } },
    });
  });

  it('declares every route in the API document and serves no write', async () => {
    const fixture = await application();
    const { router } = await routerFor(fixture, () => 'update');
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Test', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(document.components?.schemas?.ConfigListMeta).toMatchObject({
      required: expect.arrayContaining(['sections', 'namedEntries', 'status']),
      properties: {
        status: {
          properties: {
            store: { required: expect.arrayContaining(['sealed']) },
          },
        },
      },
    });
    expect(
      Object.values(document.paths ?? {}).flatMap((item) =>
        ['get', 'patch', 'post'].flatMap(
          (method) =>
            (item as Record<string, { operationId?: string } | undefined>)[
              method
            ]?.operationId ?? [],
        ),
      ),
    ).toEqual(['configGet', 'configStatus']);
  });
});

describe('configuration synchronization', () => {
  it('converges two instances through the notifier and records their node status', async () => {
    const first = await application({
      adapter: 'testBus',
      providers: [SharedBusProvider],
    });
    const second = await start(
      {
        configPath: first.config.path,
        env: {
          SECRETS_KEYS: secretsKeys,
          APP_STORAGE_DIR: path.join(first.config.directory, 'second'),
          APP_CONFIG_NODE_ID: 'second',
        },
        viteDevUrl: false,
      },
      [SharedBusProvider],
    );
    cleanups.push(() => second.close());
    const sync = first.application.container.resolve(configSyncToken);
    expect(first.application.config.get('config.node.id')).toBeUndefined();
    expect(sync.nodeId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
    );
    const events: unknown[] = [];
    bus.add((event) => {
      events.push(event);
    });
    cleanups.push(async () => bus.clear());
    // The application's own update, not a route, announces the write; polling is off.
    const result = await first.application.config.update!(
      [{ op: 'set', path: 'feature.level', value: 'debug' }],
      { expectedRevision: '0' },
    );
    expect(result.takesEffect).toBe('now');
    expect(second.application.config.get('feature.level')).toBe('debug');
    expect(events).toHaveLength(1);
    // Writing the same value again changes nothing and announces nothing.
    const again = await first.application.config.update!(
      [{ op: 'set', path: 'feature.level', value: 'debug' }],
      { expectedRevision: '1' },
    );
    expect(again).toMatchObject({ changed: [], revision: '1' });
    expect(events).toHaveLength(1);

    const status = await sync.status();
    expect(status).toMatchObject({
      storeRevision: '1',
      notifier: { adapter: 'testBus', sharing: 'shared' },
      nodes: { total: 2, online: 2, applied: 2, pendingRestart: 0 },
      deploymentRevisionDiverged: false,
      envRevisionDiverged: false,
      warnings: [],
    });
    expect(status.items.map(({ nodeId }) => nodeId)).toContain('second');
    expect(status.items.map(({ nodeId }) => nodeId)).toContain(sync.nodeId);

    await second.close();
    expect((await sync.status()).nodes.total).toBe(1);
  });

  it('converges by polling without a shared notifier and reports divergent layers', async () => {
    const first = await application();
    const second = await start({
      configPath: first.config.path,
      env: {
        SECRETS_KEYS: secretsKeys,
        APP_STORAGE_DIR: path.join(first.config.directory, 'second'),
        APP_CONFIG_NODE_ID: 'second',
        APP_FEATURE_LEVEL: 'warn',
      },
      viteDevUrl: false,
    });
    cleanups.push(() => second.close());
    const sync = first.application.container.resolve(configSyncToken);
    await first.application.config.update!(
      [{ op: 'set', path: 'feature.label', value: 'next' }],
      { expectedRevision: '0' },
    );
    // The in-process notifier reaches only the first instance's own process listeners.
    const peer = second.application.container.resolve(configSyncToken);
    expect(second.application.config.status!().revision).toBe('0');
    await peer.reconcile('poll');
    expect(second.application.config.status!()).toMatchObject({
      revision: '1',
      pendingRestart: ['feature.label'],
    });
    const status = await sync.status();
    expect(status).toMatchObject({
      notifier: { sharing: 'local' },
      nodes: { online: 2, applied: 2, pendingRestart: 2 },
      envRevisionDiverged: true,
      deploymentRevisionDiverged: false,
      warnings: [{ code: 'CONFIG_NOTIFIER_LOCAL' }],
    });
  });

  it('refreshes node status when an external reload changes the deployment file', async () => {
    const fixture = await application();
    const sync = fixture.application.container.resolve(configSyncToken);
    const before = await sync.status();
    const initialDeployment = before.items[0].deploymentRevision;
    expect(before.nodes.pendingRestart).toBe(0);

    // Simulate a Host config publish that replaces the deployment file and calls config.reload() without writing the store.
    const existing = JSON.parse(
      readFileSync(fixture.config.path, 'utf8'),
    ) as Record<string, unknown>;
    writeFileSync(
      fixture.config.path,
      JSON.stringify({
        ...existing,
        feature: {
          ...((existing.feature as Record<string, unknown> | undefined) ?? {}),
          label: 'reloaded-from-host',
        },
      }),
    );
    await fixture.application.config.reload();

    const after = await sync.status();
    expect(after.storeRevision).toBe('0');
    expect(after.nodes.pendingRestart).toBe(1);
    expect(after.items[0].deploymentRevision).not.toBe(initialDeployment);
    expect(after.items[0].pendingRestart).toEqual(['feature.label']);
  });

  it('writes its node row one at a time and never brings it back after shutdown', async () => {
    const fixture = await application();
    const sync = fixture.application.container.resolve(configSyncToken);
    const rows = async () => (await sync.status()).items.length;
    expect(await rows()).toBe(1);
    // Two reconciles while the row is missing each fall back to an insert; one at a time, the second updates instead.
    await fixture.application.container
      .resolve(databaseManagerToken)
      .connection()
      .query.deleteFrom('configNodes')
      .allowAllRows()
      .execute();
    await Promise.all([sync.reconcile('poll'), sync.reconcile('poll')]);
    expect(await rows()).toBe(1);

    // A reconcile still reading the store when the node stops must not record the row again.
    let release!: () => void;
    const reading = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(fixture.application.config, 'reload').mockImplementationOnce(
      async () => {
        await reading;
        return { changedNamespaces: [] };
      },
    );
    const inFlight = sync.reconcile('notify');
    await sync.shutdown();
    release();
    await inFlight;
    expect(await rows()).toBe(0);
  });

  it('counts a node online and removes day-old nodes from another time zone', async () => {
    const zone = process.env.TZ;
    cleanups.push(async () => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });
    // The nodes record their heartbeats in UTC-8; a reader in UTC sees the same instants.
    process.env.TZ = 'America/Los_Angeles';
    const fixture = await application();
    const db = fixture.application.container
      .resolve(databaseManagerToken)
      .connection();
    const [own] = await db.query
      .selectFrom('configNodes')
      .selectAll()
      .execute();
    const dayAgo = Date.now() - 24 * 60 * 60_000;
    for (const [nodeId, at] of [
      ['stale', dayAgo - 5 * 60_000],
      ['recent', dayAgo + 5 * 60_000],
    ] as const)
      await db.query
        .insertInto('configNodes')
        .values({ ...own, nodeId, heartbeatAt: new Date(at) })
        .execute();
    process.env.TZ = 'UTC';
    const sync = fixture.application.container.resolve(configSyncToken);
    expect((await sync.status()).nodes).toMatchObject({ total: 3, online: 1 });
    // The next heartbeat removes only the node silent for more than a day.
    await (sync as unknown as { heartbeat(): Promise<void> }).heartbeat();
    const status = await sync.status();
    expect(status.nodes).toMatchObject({ total: 2, online: 1 });
    expect(status.items.map((node) => node.nodeId)).toContain('recent');
  });

  it('never counts a node that refused the latest revision as applied', () => {
    const node = {
      nodeId: 'refused',
      storeRevision: '2',
      deploymentRevision: 'd',
      envRevision: 'e',
      pendingRestart: [],
      pendingRestartAll: [],
      shadowed: [],
      startedAt: new Date().toISOString(),
      reconciledAt: new Date().toISOString(),
      heartbeatAt: new Date().toISOString(),
    };
    const status = summarizeConfigNodes({
      storeRevision: '2',
      nodes: [
        { ...node, errors: [{ reason: 'CONFIG_INVALID', path: 'feature' }] },
        { ...node, nodeId: 'running', errors: [] },
      ],
      notifier: { adapter: 'inProcess', sharing: 'local' },
    });
    expect(status.nodes).toMatchObject({ online: 2, applied: 1, errors: 1 });
    expect(
      status.items.map(({ nodeId, applied }) => [nodeId, applied]),
    ).toEqual([
      ['refused', false],
      ['running', true],
    ]);
  });

  it('answers a conflict with the revision the store holds, even when this instance is behind', async () => {
    const first = await application();
    const second = await start({
      configPath: first.config.path,
      env: {
        SECRETS_KEYS: secretsKeys,
        APP_STORAGE_DIR: path.join(first.config.directory, 'second'),
        APP_CONFIG_NODE_ID: 'second',
      },
      viteDevUrl: false,
    });
    cleanups.push(() => second.close());
    await second.application.config.update!(
      [{ op: 'set', path: 'feature.level', value: 'debug' }],
      { expectedRevision: '0' },
    );
    // Polling is off and the notifier reaches only its own process, so the first instance still runs revision 0.
    expect(first.application.config.status!().revision).toBe('0');
    const { call } = await routerFor(first, () => 'update');
    for (const dryRun of [true, false])
      expect(
        await call('PATCH', '/settings', {
          expectedRevision: '0',
          dryRun,
          changes: [{ op: 'set', path: 'feature.level', value: 'warn' }],
        }),
      ).toMatchObject({
        status: 409,
        body: {
          error: {
            reason: 'CONFIG_REVISION_CONFLICT',
            metadata: { current: '1' },
          },
        },
      });
  });
});

describe('configuration redaction', () => {
  it('never returns a credential, a key below a secret-looking mapping, or a copy of a secret', async () => {
    const fixture = await createTestApp({
      createServer: (server) => start(server),
      server: { env: { SECRETS_KEYS: secretsKeys } },
      config: {
        config: { sync: { pollIntervalMs: 0 } },
        feature: {
          apiKeys: { 'sk-marker-key-name': true },
          url: 'postgres://reader:pw-marker-url@db.example.test/app',
          note: 'pw-marker-url',
        },
      },
    });
    cleanups.push(() => fixture.close());
    const { call } = await routerFor(fixture, () => 'update');
    const list = await call('GET', '/config?section=feature');
    expect(list.status).toBe(200);
    expect(JSON.stringify(list.body)).not.toMatch(/marker/u);
    expect(
      list.body.data.find(
        (item: { path: string }) => item.path === 'feature.apiKeys',
      ),
    ).toMatchObject({ type: 'object', value: '[redacted]' });
  });
});
