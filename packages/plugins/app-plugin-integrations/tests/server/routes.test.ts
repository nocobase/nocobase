import {
  ApiError,
  apiErrorHandler,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { AppConfig } from '@nocobase/app-server/config';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { Hono, type MiddlewareHandler } from 'hono';
import { describe, expect } from 'vitest';
import { z } from 'zod';

import routes from '../../server/routes/index.js';
import { createCatalogRoutes } from '../../server/routes/catalog.js';
import { createConnectionsRoutes } from '../../server/routes/connections.js';
import { IntegrationCatalog } from '../../server/services/catalog.js';
import { attachIntegrationsConfig } from '../../server/services/config-overlay.js';
import { createService, migrations } from '../helpers/fixtures.js';

const test = createDatabaseTest({ migrations });

// Stand-ins for the authentication and authorization plugins: `x-test-user` signs in, and `x-test-grants` lists the
// `connections` settings actions the caller holds.
const authenticate: MiddlewareHandler = async (context, next) => {
  if (!context.req.header('x-test-user'))
    throw new ApiError({
      status: 'UNAUTHENTICATED',
      reason: 'UNAUTHENTICATED',
      domain: 'app',
      message: 'Sign in.',
    });
  await next();
};
const authorization: MiddlewareHandler = async (context, next) => {
  const grants = (context.req.header('x-test-grants') ?? '').split(',');
  context.set('authz', {
    require: ({
      resource,
      action,
    }: {
      resource: { id: string };
      action: string;
    }) => {
      if (resource.id !== 'integrations' || !grants.includes(action))
        throw new ApiError({
          status: 'PERMISSION_DENIED',
          reason: 'AUTHORIZATION_DENIED',
          domain: 'authorization',
          message: 'Denied.',
        });
      return Promise.resolve();
    },
  } as never);
  await next();
};

function mount(fixture: ReturnType<typeof createService>): Hono {
  const app = new Hono();
  app.onError(apiErrorHandler);
  app.route(
    '/api',
    createConnectionsRoutes({
      authenticate,
      authorization,
      service: fixture.service,
      integrations: fixture.registry,
      config: fixture.config,
      publicBasePath: () => '/main',
    }),
  );
  return app;
}

const as = (grants: string, body?: unknown): RequestInit => ({
  headers: {
    'x-test-user': '1',
    'x-test-grants': grants,
    'content-type': 'application/json',
  },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

describe('connections routes', () => {
  test('answer anonymous callers 401 and callers without the grant 403', async ({
    connection,
  }) => {
    const app = mount(createService(connection));
    expect((await app.request('/api/integrations/connections')).status).toBe(
      401,
    );
    expect(
      (await app.request('/api/integrations/connections', as(''))).status,
    ).toBe(403);
    // Reading does not let anyone change.
    const create = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('read', {
        integration: 'fake',
        name: 'X',
        settings: { team: 'a' },
      }),
    });
    expect(create.status).toBe(403);
    expect((await app.request('/api/integrations', as('read'))).status).toBe(
      200,
    );
  });

  test('lists what an integration can be switched on for, and keeps the capabilities a connection is created with', async ({
    connection,
  }) => {
    const app = mount(createService(connection));
    const integrations = await app.request('/api/integrations', as('read'));
    await expect(integrations.json()).resolves.toMatchObject({
      data: [
        {
          id: 'fake',
          capabilities: [
            { id: 'read', default: true },
            { id: 'write', default: false },
          ],
        },
      ],
    });
    const created = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', {
        integration: 'fake',
        settings: { team: 'a' },
        capabilities: ['write'],
      }),
    });
    await expect(created.json()).resolves.toMatchObject({
      data: { capabilities: ['write'], capabilityChecks: null },
    });
    const refused = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', {
        integration: 'fake',
        settings: { team: 'a' },
        capabilities: ['admin'],
      }),
    });
    expect(refused.status).toBe(400);
    await expect(refused.json()).resolves.toMatchObject({
      error: { reason: 'UNKNOWN_CAPABILITY' },
    });
  });

  test('name a connection created without a name after its integration', async ({
    connection,
  }) => {
    const app = mount(createService(connection));
    const created = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', { integration: 'fake', settings: { team: 'a' } }),
    });
    expect(created.status).toBe(201);
    await expect(created.json()).resolves.toMatchObject({
      data: { integration: 'fake', name: 'fake' },
    });
  });

  test('create, read, test, list runs, update and delete without answering secrets', async ({
    connection,
  }) => {
    const app = mount(createService(connection));
    const created = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', {
        integration: 'fake',
        name: 'Main',
        enabled: true,
        settings: { team: 'a' },
        secrets: { token: 'tok-123' },
      }),
    });
    expect(created.status).toBe(201);
    const text = await created.text();
    expect(text).not.toContain('tok-123');
    const { data } = JSON.parse(text) as {
      data: { id: string; secretsSet: string[] };
    };
    expect(data.secretsSet).toEqual(['token']);

    const list = await app.request(
      '/api/integrations/connections?integration=fake',
      as('read'),
    );
    await expect(list.json()).resolves.toMatchObject({
      data: [{ id: data.id, name: 'Main', integrationRegistered: true }],
      meta: { total: 1 },
    });

    const tested = await app.request(
      `/api/integrations/connections/${data.id}/test`,
      {
        method: 'POST',
        ...as('manage'),
      },
    );
    await expect(tested.json()).resolves.toMatchObject({
      data: {
        state: 'succeeded',
        connection: { state: 'ok', identity: { bot: 'bot-of-tok-123' } },
      },
    });
    const runs = await app.request(
      `/api/integrations/connections/${data.id}/runs`,
      as('read'),
    );
    // A test is recorded, but the connection's state tells how it went; the runs are what ran on their own.
    await expect(runs.json()).resolves.toEqual({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0 },
    });

    const invalid = await app.request(
      `/api/integrations/connections/${data.id}`,
      {
        method: 'PATCH',
        ...as('manage', { settings: { team: '' } }),
      },
    );
    expect(invalid.status).toBe(400);
    await expect(invalid.json()).resolves.toMatchObject({
      error: { reason: 'INVALID_SETTINGS', domain: 'integrations' },
    });
    const unknownField = await app.request(
      `/api/integrations/connections/${data.id}`,
      {
        method: 'PATCH',
        ...as('manage', { colour: 'red' }),
      },
    );
    expect(unknownField.status).toBe(400);

    const updated = await app.request(
      `/api/integrations/connections/${data.id}`,
      {
        method: 'PATCH',
        ...as('manage', { name: 'Renamed', secrets: { token: null } }),
      },
    );
    await expect(updated.json()).resolves.toMatchObject({
      data: { name: 'Renamed', secretsSet: [] },
    });

    const removed = await app.request(
      `/api/integrations/connections/${data.id}`,
      {
        method: 'DELETE',
        ...as('manage'),
      },
    );
    expect(removed.status).toBe(204);
    expect(
      (
        await app.request(
          `/api/integrations/connections/${data.id}`,
          as('read'),
        )
      ).status,
    ).toBe(404);
  });

  test('answer runs a page at a time, the newest first, with how many there are', async ({
    connection,
  }) => {
    const fixture = createService(connection);
    const app = mount(fixture);
    const { id } = await fixture.service.create({
      integration: 'fake',
      name: 'Paged',
      enabled: true,
      settings: { team: 'a' },
    });
    await connection.query
      .insertInto('connectionRuns')
      .values([
        ...Array.from({ length: 5 }, (_, index) => ({
          id: `run-${index}`,
          connectionId: id,
          kind: 'sync',
          state: 'succeeded',
          startedAt: new Date(Date.UTC(2026, 11, 1, 0, index)),
        })),
        {
          id: 'test-1',
          connectionId: id,
          kind: 'test',
          state: 'succeeded',
          startedAt: new Date(Date.UTC(2026, 11, 1, 1)),
        },
      ])
      .execute();
    const page = async (query: string) =>
      (await (
        await app.request(
          `/api/integrations/connections/${id}/runs?${query}`,
          as('read'),
        )
      ).json()) as {
        data: { id: string }[];
        meta: { page: number; pageSize: number; total: number };
      };
    const second = await page('page=2&pageSize=2');
    expect(second.data.map((run) => run.id)).toEqual(['run-2', 'run-1']);
    expect(second.meta).toEqual({ page: 2, pageSize: 2, total: 5 });
    expect((await page('page=3&pageSize=2')).data.map((run) => run.id)).toEqual(
      ['run-0'],
    );
    expect(
      (
        await app.request(
          `/api/integrations/connections/${id}/runs?pageSize=101`,
          as('read'),
        )
      ).status,
    ).toBe(400);
  });

  test('take a verified webhook publicly, store it once and refuse a bad signature', async ({
    connection,
  }) => {
    const fixture = createService(connection);
    const app = mount(fixture);
    const { id } = await fixture.service.create({
      integration: 'fake',
      name: 'Hooks',
      enabled: true,
      settings: { team: 'a' },
      secrets: { signingSecret: 'sig' },
    });
    const deliver = (headers: Record<string, string>) =>
      app.request(`/api/integrations/connections/${id}/webhook`, {
        method: 'POST',
        headers: { 'x-signature': 'sig', ...headers },
        body: '{"event":1}',
      });
    expect((await deliver({ 'x-signature': 'bad' })).status).toBe(401);
    const first = await deliver({ 'x-delivery': 'd-1' });
    await expect(first.json()).resolves.toEqual({
      data: { received: true, duplicate: false },
    });
    await expect(
      (await deliver({ 'x-delivery': 'd-1' })).json(),
    ).resolves.toEqual({
      data: { received: true, duplicate: true },
    });
    await expect(
      (await deliver({ 'x-challenge': 'abc' })).json(),
    ).resolves.toEqual({
      challenge: 'abc',
    });
    expect(
      (
        await app.request('/api/integrations/connections/unknown/webhook', {
          method: 'POST',
          body: '{}',
        })
      ).status,
    ).toBe(404);
    const stored = await connection.query
      .selectFrom('connectionWebhookEvents')
      .select(['externalId', 'body'])
      .execute();
    expect(stored).toEqual([{ externalId: 'd-1', body: '{"event":1}' }]);
  });

  test('say where a connection takes webhooks and what its inbox holds, to a reader', async ({
    connection,
  }) => {
    const fixture = createService(connection);
    const app = mount(fixture);
    const { id } = await fixture.service.create({
      integration: 'fake',
      name: 'Hooks',
      enabled: true,
      settings: { team: 'a' },
      secrets: { signingSecret: 'sig' },
    });
    const summary = async () =>
      (
        (await (
          await app.request(
            `/api/integrations/connections/${id}/webhook`,
            as('read'),
          )
        ).json()) as { data: Record<string, unknown> }
      ).data;
    expect(await summary()).toEqual({
      supported: true,
      path: `/main/api/integrations/connections/${id}/webhook`,
      lastReceivedAt: null,
      pending: 0,
      failed: 0,
      lastError: null,
    });
    await app.request(`/api/integrations/connections/${id}/webhook`, {
      method: 'POST',
      headers: { 'x-signature': 'sig', 'x-delivery': 'd-1' },
      body: '{"event":1}',
    });
    await connection.query
      .insertInto('connectionWebhookEvents')
      .values({
        id: 'failed-1',
        connectionId: id,
        externalId: 'd-0',
        headers: '{}',
        body: '{}',
        state: 'failed',
        attempts: 5,
        lastError: 'Handler gave up',
        receivedAt: new Date('2026-01-01T00:00:00.000Z'),
      })
      .execute();
    expect(await summary()).toMatchObject({
      pending: 1,
      failed: 1,
      lastError: 'Handler gave up',
      lastReceivedAt: expect.any(String),
    });
    expect(
      (await app.request(`/api/integrations/connections/${id}/webhook`, as('')))
        .status,
    ).toBe(403);
  });

  test('save a configuration-backed connection into app.config, list the file entries without secrets, disabled ones as such, and refuse a taken name', async ({
    connection,
  }) => {
    const config = new AppConfig();
    config.load({
      name: 'file',
      read: () =>
        Promise.resolve({
          kind: 'map',
          value: {
            mail: {
              providers: {
                'from-file': { type: 'gmail', clientId: 'f', secret: 's' },
                'off-file': { type: 'gmail', clientId: 'o', enabled: false },
              },
            },
          },
        }),
    });
    attachIntegrationsConfig(config);
    await config.loadAll();
    // Mail's services apply at once, as its section declares.
    config.defineSections(
      new Map([
        [
          'mail',
          {
            validators: [],
            public: [],
            apply: [{ 'providers.**': 'live' }],
          },
        ],
      ]),
    );
    const fixture = createService(connection, config);
    fixture.registry.register({
      id: 'mail-oauth',
      family: 'mail',
      secretFields: ['secret'],
      settingsSchema: z.strictObject({ clientId: z.string() }),
      config: {
        path: 'mail.providers',
        entries: 'named',
        defaultName: 'google',
        fixed: { type: 'gmail' },
      },
      usage: (names) =>
        Promise.resolve(Object.fromEntries(names.map((name) => [name, 2]))),
    });
    const app = mount(fixture);

    const listed = await app.request('/api/integrations', as('read'));
    const integrations = (await listed.json()) as {
      data: { id: string; config: unknown }[];
    };
    expect(integrations.data.find(({ id }) => id === 'mail-oauth')).toEqual({
      id: 'mail-oauth',
      family: 'mail',
      secretFields: ['secret'],
      capabilities: [],
      webhook: false,
      longLived: false,
      testable: false,
      context: null,
      config: {
        path: 'mail.providers',
        entries: 'named',
        defaultName: 'google',
        applied: true,
        staticEntries: [
          {
            name: 'from-file',
            source: 'config',
            enabled: true,
            settings: { clientId: 'f' },
            secretsSet: ['secret'],
            usage: 2,
          },
          // Switched off in the file: shown disabled, `enabled` not among its settings.
          {
            name: 'off-file',
            source: 'config',
            enabled: false,
            settings: { clientId: 'o' },
            secretsSet: [],
            usage: 2,
          },
        ],
        environmentLocks: [],
      },
    });

    const created = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', {
        integration: 'mail-oauth',
        enabled: true,
        settings: { clientId: 'page' },
        secrets: { secret: 'hidden' },
      }),
    });
    expect(created.status).toBe(201);
    const { data } = (await created.json()) as {
      data: { id: string; name: string; usage: number };
    };
    expect(data).toMatchObject({ name: 'google', usage: 2 });
    expect(JSON.stringify(data)).not.toContain('hidden');
    expect(config.get('mail.providers.google')).toEqual({
      type: 'gmail',
      clientId: 'page',
      secret: 'hidden',
      enabled: true,
    });

    const taken = await app.request('/api/integrations/connections', {
      method: 'POST',
      ...as('manage', {
        integration: 'mail-oauth',
        name: 'from-file',
        settings: { clientId: 'x' },
      }),
    });
    expect(taken.status).toBe(409);
    await expect(taken.json()).resolves.toMatchObject({
      error: { reason: 'NAME_TAKEN', domain: 'integrations' },
    });
    // Nothing to test: the connection shows as configured instead.
    const tested = await app.request(
      `/api/integrations/connections/${data.id}/test`,
      { method: 'POST', ...as('manage') },
    );
    expect(tested.status).toBe(400);
    await expect(tested.json()).resolves.toMatchObject({
      error: { reason: 'TEST_NOT_SUPPORTED' },
    });
  });

  test('answer the catalog to a reader only, with the application address the prompts use', async () => {
    const app = new Hono();
    app.onError(apiErrorHandler);
    app.route(
      '/api',
      createCatalogRoutes({
        authenticate,
        authorization,
        catalog: new IntegrationCatalog({
          rootDir: '/nowhere',
          plugins: {
            list: () =>
              Promise.resolve({ data: [], meta: { deployed: false } }),
          },
        }),
        publicOrigin: () => 'https://app.example.com',
        publicBasePath: () => '/main',
      }),
    );
    expect((await app.request('/api/integrations/catalog')).status).toBe(401);
    expect(
      (await app.request('/api/integrations/catalog', as(''))).status,
    ).toBe(403);
    const catalog = await app.request(
      '/api/integrations/catalog?client=@acme/app-plugin-chat',
      as('read'),
    );
    await expect(catalog.json()).resolves.toEqual({
      data: [],
      meta: {
        total: 0,
        deployed: false,
        publicOrigin: 'https://app.example.com',
        publicBasePath: '/main',
      },
    });
  });

  test('declare every route for the API document', async ({ connection }) => {
    const fixture = createService(connection);
    const router = createConnectionsRoutes({
      authenticate,
      authorization,
      service: fixture.service,
      integrations: fixture.registry,
      config: fixture.config,
      publicBasePath: () => '/main',
    });
    router.route(
      '/',
      createCatalogRoutes({
        authenticate,
        authorization,
        catalog: new IntegrationCatalog({
          rootDir: '/nowhere',
          plugins: {
            list: () =>
              Promise.resolve({ data: [], meta: { deployed: false } }),
          },
        }),
        publicOrigin: () => null,
        publicBasePath: () => '/main',
      }),
    );
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'test', version: '0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(JSON.stringify(document)).toContain('integrationsReceiveWebhook');
    expect(JSON.stringify(document)).toContain('integrationsListCatalog');
    expect(routes).toHaveLength(1);
  });
});
