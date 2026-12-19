import { AuditProvider } from '../src/runtime.js';
import { databaseManagerToken } from '@nocobase/db';
import { provisionTestDatabases } from '@nocobase/db-testing';
import { Hono } from 'hono';
import { getRequestLocale } from '@nocobase/i18n/server';
import { expect, it, vi } from 'vitest';

import { Application } from '@nocobase/app-server/application';
import {
  auditRecordKey,
  describeAudit,
  auditServiceToken,
  type AuditConfig,
  type AuditEvent,
} from '../src/index.js';
import {
  I18nProvider,
  i18nHttpMiddleware,
  i18nToken,
} from '@nocobase/app-server/i18n';
import {
  AppConfig,
  configStoreRegistryToken,
  createAppPaths,
  defineAppConfig,
} from '@nocobase/app-server/config';
import {
  ApiError,
  defineApiRoutes,
  defineRepositoryApiRoutes,
  describeRoute,
  getForwardedApiContextObserver,
  matchForwardedApiRoute,
  observeForwardedApiContext,
} from '@nocobase/app-server/router';
import { BlockList } from 'node:net';
import { auditMiddleware } from '../src/request.js';
import { AuditCoordinator } from '../src/service.js';

async function appWithAudit(
  settings: AuditConfig = {},
  ipAddress?: {
    readonly trustedProxies: readonly unknown[];
    readonly ipAddressHeaders?: readonly string[];
  },
): Promise<{
  app: Application<AppConfig>;
  events: AuditEvent[];
}> {
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({
    audit: {
      transports: { capture: { driver: 'memory' } },
      ...settings,
    },
    ...(ipAddress && { auth: { advanced: { ipAddress } } }),
  });
  const app = new Application({
    config,
    paths: createAppPaths({ rootDir: '/test/audit' }),
  });
  app.addServiceProvider(AuditProvider);
  const events: AuditEvent[] = [];
  app.container.resolve(auditServiceToken).registerDriver({
    name: 'memory',
    createTransport: () => ({
      write: (event) => {
        events.push(event);
      },
    }),
  });
  return { app, events };
}

function request(path: string, json: unknown, headers?: HeadersInit): Request {
  const allHeaders = new Headers(headers);
  allHeaders.set('content-type', 'application/json');
  return new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    body: JSON.stringify(json),
    headers: allHeaders,
  });
}

it.each([undefined, true, false])(
  'applies every route body setting with the application setting %s',
  async (captureBody) => {
    const { app, events } = await appWithAudit({ captureBody });
    const resolveTargets = vi.fn(({ response }: { response: unknown }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'items', key: id };
    });
    const optionNames = ['unset', 'on', 'off'] as const;
    const values = [undefined, true, false] as const;
    const enabledByApp = {
      unset: [false, true, false],
      on: [true, true, false],
      off: [false, false, false],
    };
    const expected =
      enabledByApp[
        captureBody === undefined ? 'unset' : captureBody ? 'on' : 'off'
      ];
    const requestBody = { name: 'new item' };
    const responseBody = { data: { id: 'item-1' } };
    app.addRoutes(
      defineApiRoutes(() => {
        const router = new Hono();
        for (const [index, routeSetting] of values.entries()) {
          router.post(
            `/items/${optionNames[index]}`,
            describeAudit({
              action: 'items.create',
              captureBody: routeSetting,
              target: () => ({ collection: 'items' }),
              resolveTargets,
            }),
            (context) => context.json(responseBody, 201),
          );
        }
        return router;
      }),
    );
    try {
      await app.start();
      for (const [index, name] of optionNames.entries()) {
        const input = request(`items/${name}`, requestBody);
        const cloneRequest = vi.spyOn(input, 'clone');
        const cloneResponse = vi.spyOn(Response.prototype, 'clone');
        const readStream = vi.spyOn(ReadableStream.prototype, 'getReader');
        const parse = vi.spyOn(JSON, 'parse');
        try {
          const response = await app.fetch(input);
          expect(response.status).toBe(201);
          if (expected[index]) {
            expect(events[index]).toMatchObject({
              request: requestBody,
              response: responseBody,
              targets: [{ collection: 'items', key: 'item-1' }],
            });
          } else {
            expect(cloneRequest).not.toHaveBeenCalled();
            expect(cloneResponse).not.toHaveBeenCalled();
            expect(readStream).not.toHaveBeenCalled();
            expect(parse).not.toHaveBeenCalledWith(JSON.stringify(requestBody));
            expect(parse).not.toHaveBeenCalledWith(
              JSON.stringify(responseBody),
            );
            expect(events[index]).toMatchObject({
              request: undefined,
              response: undefined,
              targets: [{ collection: 'items', key: undefined }],
            });
            expect(resolveTargets).toHaveBeenLastCalledWith(
              {
                status: 201,
                request: undefined,
                response: undefined,
                value: undefined,
              },
              expect.anything(),
            );
          }
        } finally {
          cloneRequest.mockRestore();
          cloneResponse.mockRestore();
          readStream.mockRestore();
          parse.mockRestore();
        }
      }
    } finally {
      await app.shutdown();
    }
  },
);

it('retains a basic event when a target resolver throws and reports no sensitive details', async () => {
  const { app, events } = await appWithAudit();
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/items/:id',
        describeAudit({
          action: 'items.update',
          target: (context) => ({
            collection: 'items',
            key: context.req.param('id'),
          }),
          resolveTargets: () => {
            throw new Error('private resolver data');
          },
        }),
        (context) => context.json({ data: 'updated' }),
      );
      return router;
    }),
  );
  try {
    const response = await app.fetch(request('items/item-1', {}));
    expect(await response.json()).toEqual({ data: 'updated' });
    expect(events).toMatchObject([
      {
        action: 'items.update',
        outcome: 'success',
        status: 200,
        targets: [{ collection: 'items', key: 'item-1' }],
      },
    ]);
    expect(log.mock.calls).toEqual([['Could not resolve audit targets.']]);
  } finally {
    log.mockRestore();
    await app.shutdown();
  }
});

it('masks entire sensitive fields on both snapshots and ignores forwarding without a trust list', async () => {
  const { app, events } = await appWithAudit({
    redact: { fields: ['privateMarker'], paths: ['settings.privateFields'] },
    transports: {
      first: { driver: 'memory' },
      second: { driver: 'memory' },
    },
  });
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/settings/:id',
        describeAudit({
          target: (context) => ({
            collection: 'settings',
            key: {
              id: context.req.param('id'),
              privateMarker: 'target secret',
            },
          }),
          redact: {
            paths: [
              'team.0.mobile',
              'members.mobile',
              'groups.0.members.mobile',
              'matrix.0.mobile',
            ],
            fields: ['routeMarker'],
          },
          captureBody: true,
        }),
        describeRoute({ operationId: 'changeSettings', tags: ['Settings'] }),
        async (context) => context.json(await context.req.json()),
      );
      return router;
    }),
  );
  try {
    const json = {
      team: [{ mobile: 'private' }, { mobile: 'public' }],
      matrix: [[{ mobile: 'private' }], [{ mobile: 'public' }]],
      members: [
        { mobile: 'private first', label: 'keep' },
        { mobile: 'private second' },
      ],
      groups: [
        { members: [{ mobile: 'private' }, { mobile: 'private' }] },
        { members: [{ mobile: 'public' }] },
      ],
      password: { visibleWithoutWholeFieldMask: 'never persist' },
      apiKey: ['never persist'],
      settings: {
        privateFields: ['never persist'],
        other: { privateMarker: 'nested value', routeMarker: 'route value' },
        visible: 'keep',
      },
      nested: {
        cookie: 'never persist',
        authorization: 'never persist',
        secret: 'never persist',
      },
    };
    const response = await app.fetch(
      request('settings/abc', json, { 'x-forwarded-for': '198.51.100.42' }),
      {
        incoming: { socket: { remoteAddress: '192.0.2.5' } },
      },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(json);
    expect(events).toHaveLength(2);
    expect(events[1]).toEqual(events[0]);
    const expected = {
      team: [{ mobile: '******' }, { mobile: 'public' }],
      matrix: [[{ mobile: '******' }], [{ mobile: 'public' }]],
      members: [{ mobile: '******', label: 'keep' }, { mobile: '******' }],
      groups: [
        { members: [{ mobile: '******' }, { mobile: '******' }] },
        { members: [{ mobile: 'public' }] },
      ],
      password: '******',
      apiKey: '******',
      settings: {
        privateFields: '******',
        other: { privateMarker: '******', routeMarker: '******' },
        visible: 'keep',
      },
      nested: { cookie: '******', authorization: '******', secret: '******' },
    };
    expect(events[0]).toMatchObject({
      action: 'changeSettings',
      targets: [
        { collection: 'settings', key: { id: 'abc', privateMarker: '******' } },
      ],
      ip: '192.0.2.5',
      request: expected,
      response: expected,
    });
  } finally {
    await app.shutdown();
  }
});

it.each<{
  name: string;
  trustedProxies: readonly unknown[];
  ipAddressHeaders?: readonly string[];
  peer: string;
  headers: Record<string, string>;
  expected: string;
  invalidEntries?: readonly number[];
}>([
  {
    name: 'uses the nearest untrusted address along a trusted proxy chain',
    trustedProxies: ['192.0.2.0/24', '203.0.113.9'],
    peer: '192.0.2.10',
    headers: { 'x-forwarded-for': '198.51.100.99, 198.51.100.42, 203.0.113.9' },
    expected: '198.51.100.42',
  },
  {
    name: 'uses the first configured header that resolves a client',
    trustedProxies: ['192.0.2.0/24', '203.0.113.9'],
    ipAddressHeaders: ['X-Real-IP', 'X-Forwarded-For'],
    peer: '192.0.2.10',
    headers: {
      'x-real-ip': '198.51.100.99, 198.51.100.42, 203.0.113.9',
      'x-forwarded-for': '198.51.100.123',
    },
    expected: '198.51.100.42',
  },
  {
    name: 'tries the next configured header when the preferred chain is unusable',
    trustedProxies: ['192.0.2.0/24'],
    ipAddressHeaders: ['X-Client-IP', 'X-Real-IP', 'X-Forwarded-For'],
    peer: '192.0.2.10',
    headers: {
      'x-real-ip': '198.51.100.99, invalid, 192.0.2.20',
      'x-forwarded-for': '198.51.100.42',
    },
    expected: '198.51.100.42',
  },
  {
    name: 'ignores forged headers from an untrusted peer',
    trustedProxies: ['192.0.2.0/24'],
    ipAddressHeaders: ['X-Real-IP', 'X-Forwarded-For'],
    peer: '198.51.100.10',
    headers: {
      'x-real-ip': '198.51.100.123',
      'x-forwarded-for': '198.51.100.99, 192.0.2.20',
    },
    expected: '198.51.100.10',
  },
  {
    name: 'takes the socket peer when the trust list is empty',
    trustedProxies: [],
    peer: '192.0.2.10',
    headers: { 'x-forwarded-for': '198.51.100.99' },
    expected: '192.0.2.10',
  },
  {
    name: 'falls back to the peer when forwarding does not identify a client',
    trustedProxies: ['192.0.2.0/24'],
    ipAddressHeaders: ['X-Real-IP'],
    peer: '192.0.2.10',
    headers: {
      'x-real-ip': '192.0.2.20',
      'x-forwarded-for': '198.51.100.99',
    },
    expected: '192.0.2.10',
  },
  {
    name: 'warns about invalid proxies while keeping valid entries',
    trustedProxies: ['invalid', '192.0.2.0/33', '192.0.2.0/24'],
    peer: '192.0.2.10',
    headers: { 'x-forwarded-for': '198.51.100.42' },
    expected: '198.51.100.42',
    invalidEntries: [0, 1],
  },
  {
    name: 'ignores forwarding when all proxy entries are invalid',
    trustedProxies: [42, '2001:db8::/129', '192.0.2.10/'],
    ipAddressHeaders: ['X-Real-IP'],
    peer: '192.0.2.10',
    headers: { 'x-real-ip': '198.51.100.99' },
    expected: '192.0.2.10',
    invalidEntries: [0, 1, 2],
  },
])(
  '$name',
  async ({
    trustedProxies,
    ipAddressHeaders,
    peer,
    headers,
    expected,
    invalidEntries = [],
  }) => {
    const { app, events } = await appWithAudit(
      {},
      { trustedProxies, ipAddressHeaders },
    );
    app.addRoutes(
      defineApiRoutes(() => {
        const router = new Hono();
        router.post(
          '/example',
          describeAudit({ action: 'example' }),
          (context) => context.body(null, 204),
        );
        return router;
      }),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const response = await app.fetch(request('example', {}, headers), {
        incoming: { socket: { remoteAddress: peer } },
      });
      expect(response.status).toBe(204);
      expect(events).toMatchObject([{ ip: expected }]);
      expect(warn.mock.calls).toEqual(
        invalidEntries.map((index) => [
          `Ignoring auth.advanced.ipAddress.trustedProxies[${index}]: expected an IP address or CIDR range.`,
        ]),
      );
    } finally {
      warn.mockRestore();
      await app.shutdown();
    }
  },
);

it('bounds raw and serialized body snapshots while preserving the response', async () => {
  const { app, events } = await appWithAudit();
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/large',
        describeAudit({ action: 'test:large', captureBody: true }),
        async (context) => {
          const input = await context.req.json<{ value: string }>();
          return context.json({
            length: input.value.length,
            value: 'x'.repeat(20 * 1024),
          });
        },
      );
      return router;
    }),
  );
  try {
    const response = await app.fetch(
      request('large', { value: 'x'.repeat(260 * 1024) }),
    );
    expect(await response.json()).toMatchObject({ length: 260 * 1024 });
    expect(events[0]).toMatchObject({
      request: { $auditTruncated: true },
      response: { $auditTruncated: true },
    });
  } finally {
    await app.shutdown();
  }
});

it('matches baseline Repository responses and query operations with no audit destination', async () => {
  const databases = await provisionTestDatabases();
  const fixture = await databases.open();
  const config = new AppConfig();
  await config.loadAll();
  const app = new Application({
    config,
    paths: createAppPaths({ rootDir: '/test/audit' }),
  });
  const connection = fixture.database.connection();
  try {
    await connection.builder.createCollection('auditOrders', (collection) => {
      collection.string('id').primary();
      collection.string('name');
    });
    app.container.instance(databaseManagerToken, fixture.database);
    const policy = {
      read: true,
      create: true,
      update: true,
      delete: true,
    } as const;
    app.addRoutes(
      defineRepositoryApiRoutes({
        repositories: [
          { name: 'auditOrders', policy, actions: { createOne: {} } },
        ],
      }),
    );
    const auditDeclaration = vi.fn(() => ({ action: 'test:baseline' }));
    app.addRoutes(
      defineApiRoutes(() => {
        const router = new Hono();
        // The same handler behavior the Repository route had before audit instrumentation.
        router.post(
          '/baseline',
          describeAudit(auditDeclaration),
          async (context) => {
            const { values } = await context.req.json<{
              values: { id: string; name: string };
            }>();
            const data = await connection
              .repository('auditOrders')
              .withPolicy(policy)
              .createOne({ values });
            return context.json({ data });
          },
        );
        return router;
      }),
    );
    await app.start();
    await connection.repository('auditOrders').count();
    const client = await connection.client<{
      on(event: 'query', listener: (query: { sql: string }) => void): void;
      removeListener(
        event: 'query',
        listener: (query: { sql: string }) => void,
      ): void;
    }>();
    const queries: string[] = [];
    const observe = (query: { sql: string }) => {
      queries.push(query.sql);
    };
    client.on('query', observe);
    try {
      const input = { values: { id: 'order', name: 'Draft' } };
      const baseline = await app.fetch(request('baseline', input));
      const statements = queries.splice(0);
      expect(statements.length).toBeGreaterThan(0);
      await connection
        .repository('auditOrders')
        .deleteOne({ filter: { id: 'order' } });
      queries.length = 0;
      const actual = await app.fetch(request('auditOrders/createOne', input));
      expect(actual.status).toBe(baseline.status);
      expect(await actual.json()).toEqual(await baseline.json());
      expect(queries).toEqual(statements);
      expect(auditDeclaration).not.toHaveBeenCalled();
    } finally {
      client.removeListener('query', observe);
    }
  } finally {
    await app.shutdown();
    await fixture.destroy();
    await databases.drop();
  }
});

it('honors explicit declarations before guards and uses inference only for supported routes', async () => {
  const first = await appWithAudit({ autoDetect: true });
  const second = await appWithAudit();
  const disabled = await appWithAudit({ enabled: false, autoDetect: true });
  const noDestinations = await appWithAudit({ transports: {} });
  const resolve = vi.fn(() => undefined);
  const declared = {
    action: 'explicit',
    operationName: 'A readable operation',
  };
  const explicit = describeAudit(declared);
  declared.action = 'mutated';
  const router = new Hono();
  const child = new Hono();
  child.post('/action/:id', explicit, (context) => context.body(null, 403));
  child.post(
    '/dynamic',
    describeAudit(resolve),
    describeRoute({ operationId: 'inferred', summary: 'Documented operation' }),
    (context) => context.body(null, 204),
  );
  child.post(
    '/opt-out',
    describeAudit(false),
    describeRoute({ operationId: 'excluded' }),
    (context) => context.body(null, 204),
  );
  child.post(
    '/hidden',
    describeRoute({ operationId: 'hidden', hide: true }),
    (context) => context.body(null, 204),
  );
  child.post(
    '/shown',
    describeRoute({ operationId: 'shown', hide: () => false }),
    (context) => context.body(null, 204),
  );
  child.post(
    '/hidden-dynamically',
    describeRoute({ operationId: 'hiddenDynamically', hide: () => true }),
    (context) => context.body(null, 204),
  );
  child.post(
    '/documented',
    describeRoute({ operationId: 'documented' }),
    (context) => context.body(null, 204),
  );
  child.post('/unsupported', (context) => context.body(null, 204));
  child.get('/read', describeRoute({ operationId: 'read' }), (context) =>
    context.body(null, 204),
  );
  router.route('/mounted', child);
  for (const { app } of [first, second, disabled, noDestinations])
    app.addRoutes(defineApiRoutes(() => router));
  try {
    await Promise.all(
      [first, second, disabled, noDestinations].map(async ({ app }) => {
        for (const suffix of [
          'action/example',
          'dynamic',
          'opt-out',
          'hidden',
          'shown',
          'hidden-dynamically',
          'documented',
          'unsupported',
        ])
          await app.fetch(request(`mounted/${suffix}`, {}));
        await app.fetch(new Request('http://localhost/api/mounted/read'));
        await app.fetch(request('mounted/missing', {}));
      }),
    );
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(
      first.events.map(({ action, operationName, outcome }) => ({
        action,
        operationName,
        outcome,
      })),
    ).toEqual([
      {
        action: 'explicit',
        operationName: 'A readable operation',
        outcome: 'denied',
      },
      {
        action: 'inferred',
        operationName: 'Documented operation',
        outcome: 'success',
      },
      { action: 'shown', operationName: 'shown', outcome: 'success' },
      { action: 'documented', operationName: 'documented', outcome: 'success' },
    ]);
    expect(second.events.map(({ action }) => action)).toEqual(['explicit']);
    expect(disabled.events).toEqual([]);
    expect(noDestinations.events).toEqual([]);
  } finally {
    await Promise.all([
      first.app.shutdown(),
      second.app.shutdown(),
      disabled.app.shutdown(),
      noDestinations.app.shutdown(),
    ]);
  }
});

it('loads audit translations in the stored default language at startup', async () => {
  const { app } = await appWithAudit();
  const i18n = defineAppConfig({
    defaults: { defaultLocale: 'en-US' },
    writable: ['defaultLocale'],
    apply: 'restart',
  });
  app.config.defineSections(new Map([['i18n', i18n.rules!]]));
  app.config.mergeDefaults({
    config: { store: { type: 'memory' } },
    i18n: { defaultLocale: 'en-US' },
  });
  app.addServiceProvider(I18nProvider);
  app.registerProviders();
  app.container.resolve(configStoreRegistryToken).register('memory', () => ({
    name: 'memory',
    shared: false,
    read: async () => ({
      revision: '1',
      entries: { 'i18n.defaultLocale': 'zh-CN' },
    }),
    write: async () => {
      throw new Error('Unexpected configuration write');
    },
  }));
  try {
    await app.start();
    const runtime = app.container.resolve(i18nToken);
    expect(runtime.getDefaultLocale()).toBe('zh-CN');
    expect(
      runtime.getFixedT('@nocobase/audit')('audit.operations.createOne'),
    ).toBe('创建记录');
    expect(app.config.status().warnings).not.toContainEqual(
      expect.objectContaining({ code: 'CONFIG_READ_BEFORE_STORE' }),
    );
  } finally {
    await app.shutdown();
  }
});

it('stores the same default operation name and descriptor across request languages and outcomes', async () => {
  const { app, events } = await appWithAudit();
  app.addServiceProvider(I18nProvider);
  app.registerProviders();
  const runtime = app.container.resolve(i18nToken);
  runtime.registerApplicationNamespace('@example/app', {
    'en-US': () => Promise.resolve({}),
    'zh-CN': () => Promise.resolve({}),
  });
  runtime.registerNamespace('@example/audit', {
    'en-US': () =>
      Promise.resolve({
        actions: { create: 'Create an audit example', blank: ' ' },
      }),
    'zh-CN': () => Promise.resolve({ actions: { create: '创建审计示例' } }),
  });
  app.addHttpMiddleware(i18nHttpMiddleware);
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/create/:result',
        describeAudit({
          action: 'create',
          operationName: {
            ns: '@example/audit',
            key: 'actions.create',
            defaultValue: 'Create an audit example',
          },
        }),
        (context) => {
          context.header('x-test-locale', getRequestLocale(context));
          const result = context.req.param('result');
          return context.body(
            null,
            result === 'denied' ? 403 : result === 'failure' ? 422 : 204,
          );
        },
      );
      router.post(
        '/update',
        describeAudit({
          action: 'update',
          operationName: { ns: '@example/audit', key: 'actions.missing' },
        }),
        describeRoute({ summary: 'Update an audit example' }),
        (context) => context.body(null, 204),
      );
      router.post(
        '/delete',
        describeAudit({
          action: 'delete',
          operationName: { ns: '@example/audit', key: 'actions.delete' },
        }),
        (context) => context.body(null, 204),
      );
      router.post(
        '/missing-label',
        describeAudit({
          action: 'missingLabel',
          operationName: {
            ns: '@example/audit',
            key: 'actions.missingLabel',
            defaultValue: 'English operation name',
          },
        }),
        describeRoute({ summary: 'Unused API summary' }),
        (context) => context.body(null, 204),
      );
      router.post(
        '/blank',
        describeAudit({
          action: 'blank',
          operationName: {
            ns: '@example/audit',
            key: 'actions.blank',
            defaultValue: 'Default operation name',
          },
        }),
        describeRoute({ summary: 'Unused API summary' }),
        (context) => context.body(null, 204),
      );
      return router;
    }),
  );
  try {
    for (const locale of ['en-US', 'zh-CN']) {
      for (const outcome of ['success', 'failure', 'denied']) {
        const response = await app.fetch(
          request(`create/${outcome}`, {}, { 'accept-language': locale }),
        );
        expect(response.headers.get('x-test-locale')).toBe(locale);
        expect(events.at(-1)).toMatchObject({
          action: 'create',
          operationName: 'Create an audit example',
          operationNameI18n: { ns: '@example/audit', key: 'actions.create' },
          outcome,
        });
      }
    }
    expect(events).toHaveLength(6);
    await app.fetch(
      request('missing-label', {}, { 'accept-language': 'zh-CN' }),
    );
    for (const action of ['update', 'delete', 'blank'])
      await app.fetch(request(action, {}));
    expect(
      events.slice(6).map(({ operationName, operationNameI18n }) => ({
        operationName,
        operationNameI18n,
      })),
    ).toEqual([
      {
        operationName: 'English operation name',
        operationNameI18n: {
          ns: '@example/audit',
          key: 'actions.missingLabel',
        },
      },
      {
        operationName: 'Update an audit example',
        operationNameI18n: { ns: '@example/audit', key: 'actions.missing' },
      },
      {
        operationName: 'delete',
        operationNameI18n: { ns: '@example/audit', key: 'actions.delete' },
      },
      {
        operationName: 'Default operation name',
        operationNameI18n: { ns: '@example/audit', key: 'actions.blank' },
      },
    ]);
  } finally {
    await app.shutdown();
  }
});

it('records configuration changes redacted and only while audit is active', async () => {
  const { app, events } = await appWithAudit({
    redact: { fields: ['Scope'] },
  });
  const disabled = await appWithAudit({ enabled: false });
  const fallback = vi.fn();
  try {
    for (const started of [app, disabled.app]) {
      started.config.setLogger?.({ debug: vi.fn(), info: fallback });
      await started.fetch(new Request('http://localhost/api/missing'));
    }
    await disabled.app.config.recordAudit?.({
      action: 'update',
      paths: ['app.name'],
    });
    expect(fallback).toHaveBeenCalledOnce();
    await app.config.recordAudit?.({
      action: 'restart',
      paths: ['https://user:pass@example.com/hooks/abc'],
      actor: 'user-1',
      metadata: {
        scope: 'all',
        token: 'private-token',
        source: 'Bearer abcDEF0123456789xyz',
      },
    });
    expect(fallback).toHaveBeenCalledOnce();
    expect(events).toEqual([
      expect.objectContaining({
        resource: 'config',
        action: 'restart',
        operationName: 'Restart to apply configuration',
        operationNameI18n: {
          ns: '@nocobase/audit',
          key: 'audit.operations.config.restart',
        },
        targets: [
          {
            collection: 'configEntries',
            key: 'https://example.com/hooks/[redacted]',
          },
        ],
        metadata: { scope: '******', token: '******', source: '******' },
        actor: { type: 'user', userId: 'user-1' },
      }),
    ]);
  } finally {
    await app.shutdown();
    await disabled.app.shutdown();
  }
  await app.config.recordAudit?.({ action: 'update', paths: ['app.name'] });
  expect(fallback).toHaveBeenCalledTimes(2);
  expect(events).toHaveLength(1);
});

it('merges stacked declarations and keeps auditing when a dynamic declaration throws', async () => {
  const { app, events } = await appWithAudit({ captureBody: true });
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/stacked',
        describeAudit({
          action: 'first',
          resource: 'stacked',
          operationName: {
            ns: '@example/app',
            key: 'operations.stacked',
            defaultValue: 'Stacked operation',
          },
          redact: { fields: ['alpha'] },
        }),
        describeAudit({ action: 'second', redact: { paths: ['Nested.Beta'] } }),
        describeAudit({ redact: { fields: ['gamma'] } }),
        describeAudit(() => {
          throw new Error('private resolver data');
        }),
        async (context) => context.json(await context.req.json()),
      );
      return router;
    }),
  );
  try {
    const body = { ALPHA: 'a', nested: { beta: 'b', gamma: 'c' } };
    await app.fetch(request('stacked', body));
    expect(events).toMatchObject([
      {
        action: 'second',
        resource: 'stacked',
        operationName: 'Stacked operation',
        operationNameI18n: { ns: '@example/app', key: 'operations.stacked' },
        request: {
          ALPHA: '******',
          nested: { beta: '******', gamma: '******' },
        },
        response: {
          ALPHA: '******',
          nested: { beta: '******', gamma: '******' },
        },
      },
    ]);
    expect(log.mock.calls).toEqual([['Could not collect audit event.']]);
  } finally {
    log.mockRestore();
    await app.shutdown();
  }
});

it('keeps only standard error fields of a failed response and does not wait for an unread body', async () => {
  const { app, events } = await appWithAudit({
    captureBody: true,
    redact: { paths: ['error.domain'] },
  });
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.post(
        '/nonstandard',
        describeAudit({ action: 'nonstandard' }),
        (context) =>
          context.json({ error: { reason: 'Bearer leaked-token value' } }, 400),
      );
      router.post('/forged', describeAudit({ action: 'forged' }), (context) =>
        context.json(
          {
            error: {
              code: 'secret-code-value',
              status: 'INVALID_ARGUMENT',
              reason: 'BAD',
              domain: 'orders',
            },
          },
          400,
        ),
      );
      router.post(
        '/redacted',
        describeAudit({
          action: 'redacted',
          redact: { paths: ['error.code'] },
        }),
        () => {
          throw new ApiError({
            status: 'NOT_FOUND',
            reason: 'ORDER_MISSING',
            domain: 'orders',
            message: 'Missing.',
          });
        },
      );
      router.post('/guarded', describeAudit({ action: 'guarded' }), (context) =>
        context.json({ error: { message: 'Sign in first.' } }, 401),
      );
      router.post('/failing', describeAudit({ action: 'failing' }), () => {
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'ORDER_LOCKED',
          domain: 'orders',
          message: 'Order 42 of alice@example.com is locked.',
          metadata: { owner: 'alice@example.com' },
        });
      });
      return router;
    }),
  );
  try {
    const started = performance.now();
    const response = await app.fetch(
      new Request('http://localhost/api/guarded', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // A client that never finishes sending its body.
        body: new ReadableStream<Uint8Array>(),
        duplex: 'half',
      } as RequestInit),
    );
    expect(response.status).toBe(401);
    expect(performance.now() - started).toBeLessThan(500);
    expect((await app.fetch(request('failing', {}))).status).toBe(400);
    for (const path of ['nonstandard', 'forged', 'redacted'])
      await app.fetch(request(path, {}));
    expect(events).toMatchObject([
      { action: 'guarded', outcome: 'denied', response: undefined },
      {
        action: 'failing',
        outcome: 'failure',
        request: {},
        response: {
          error: {
            code: 400,
            status: 'FAILED_PRECONDITION',
            reason: 'ORDER_LOCKED',
            domain: '******',
          },
        },
      },
      { action: 'nonstandard', response: undefined },
      { action: 'forged', response: undefined },
      {
        action: 'redacted',
        response: {
          error: {
            code: '******',
            status: 'NOT_FOUND',
            reason: 'ORDER_MISSING',
            domain: '******',
          },
        },
      },
    ]);
    expect(events[0]?.request).toBeUndefined();
    expect(JSON.stringify(events)).not.toMatch(
      /alice|locked|Sign in|leaked-token|secret-code/u,
    );
  } finally {
    await app.shutdown();
  }
});

it('records the roles of a forwarded route from the context that authorized it', async () => {
  const events: AuditEvent[] = [];
  const coordinator = new AuditCoordinator(() => undefined);
  coordinator.registerDriver({
    name: 'memory',
    createTransport: () => ({ write: (event) => void events.push(event) }),
  });
  await coordinator.start(
    { transports: { memory: { driver: 'memory' } } },
    { storageDir: '/test/audit/storage' },
  );
  const child = new Hono();
  child.post('/save', describeAudit({ action: 'portal:save' }), (context) => {
    context.set('auth' as never, { user: { id: 'portal-user' } } as never);
    context.set(
      'authz' as never,
      {
        resolvedGrantSources: () => [
          { plugin: 'permission-sets', id: 'editor' },
          { plugin: 'other', id: 'ignored' },
        ],
      } as never,
    );
    return context.body(null, 204);
  });
  const routers = [{ owner: 'portal', prefix: '/portal', router: child }];
  const router = new Hono();
  router.use(
    '*',
    auditMiddleware({
      host: {
        declaredRouteOf: () => undefined,
        declaredRouteActionOf: () => undefined,
        matchForwardedRoute: (context) =>
          matchForwardedApiRoute(context, routers),
        observeForwardedContext: observeForwardedApiContext,
        enableExecutionResult: () => undefined,
        executionResultOf: () => undefined,
        getClientAddress: () => undefined,
        getRequestId: () => 'forwarded',
      },
      service: coordinator,
      autoDetect: false,
      proxies: new BlockList(),
      ipAddressHeaders: [],
      report: () => undefined,
    }),
  );
  router.all('/portal/*', async (context) => {
    const observe = getForwardedApiContextObserver(context);
    const dispatch = new Hono();
    dispatch.use('*', async (inner, next) => {
      observe?.(inner);
      await next();
    });
    dispatch.route('/', child);
    return dispatch.request('/save', { method: 'POST' });
  });
  try {
    expect(
      (await router.request('/portal/save', { method: 'POST' })).status,
    ).toBe(204);
    expect(events).toMatchObject([
      {
        action: 'portal:save',
        actor: { type: 'user', userId: 'portal-user' },
        roles: ['editor'],
      },
    ]);
  } finally {
    await coordinator.close();
  }
});
