import { databaseHost } from '@nocobase/app-plugin-authorization/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  inspectApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import metadata from '../package.json' with { type: 'json' };
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  AuthorizationDeniedError,
  selection,
  type AuthorizationContext,
} from '@nocobase/authorization/core';
import type { DefaultAccessRule } from '@nocobase/authorization/default-access';
import {
  authorizationToken,
  createAppAuthorization,
} from '@nocobase/app-plugin-authorization/server';
import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import plugin from '../server/plugin.js';
import {
  ApiDocsService,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { defaultAccess } from '../server/authorization.js';

const PATH = '/defaultAccess';
const SETTINGS = { type: 'resource', id: 'authorization.defaultAccess' };

class MemoryStore {
  readonly rules = new Map<string, DefaultAccessRule>();
  list = async () => [...this.rules.values()];
  get = async (key: string) => this.rules.get(key);
  create = async (rule: DefaultAccessRule) => {
    this.rules.set(rule.key, rule);
    return rule;
  };
  update = async (key: string, rule: DefaultAccessRule) => {
    this.rules.delete(key);
    this.rules.set(rule.key, rule);
    return rule;
  };
  delete = async (key: string) => {
    this.rules.delete(key);
  };
  withTransaction = () => this;
}

const rule: DefaultAccessRule = {
  key: 'orders-rule',
  resource: { type: 'database.collection', id: 'orders' },
  actions: [{ action: 'read', selection: selection.records(['o1']) }],
};

function fixture(permitted = true, anonymous = false) {
  const store = new MemoryStore();
  const authz = createAppAuthorization({
    config: { plugins: [defaultAccess({ store })] },
  });
  authz.database.collections.add({ name: 'orders', title: 'Orders' });
  const require = vi.fn(async () => {
    if (!permitted)
      throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
  });
  const container = new ServiceContainer();
  container.instance(authenticationToken, {
    required: () => async (context, next) => {
      if (anonymous) return context.body(null, 401);
      await next();
    },
  } as Pick<Auth, 'required'> as Auth);
  authz.middleware = () => async (context, next) => {
    context.set(
      'authz',
      context.req.header('x-api-key')
        ? authz.for({
            principal: { type: 'user', id: 'alice' },
            keyScope: {
              keyId: 'test',
              permissions: null,
              allows: () => true,
              objects: () => 'all',
            },
          })
        : ({ require } as unknown as AuthorizationContext),
    );
    await next();
  };
  container.instance(authorizationToken, authz);
  const api = new Hono();
  const app = {
    appName: 'main',
    publicBasePath: '',
    config: new AppConfig(),
    paths: createAppPaths({ rootDir: import.meta.dirname }),
    router: api,
    container,
  };
  const ready = Promise.all(
    plugin.routes.map((route) => route.createRouter(app)),
  );
  const mounted = ready.then((routers) => {
    for (const router of routers) api.route('/', router);
    return api;
  });
  const call = async (path: string, init?: RequestInit): Promise<Response> =>
    (await mounted).request(`/authorization${path}`, init);
  const json = (method: string, body: unknown): RequestInit => ({
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { authz, store, require, call, json, mounted, app };
}

describe('default access settings routes', () => {
  it('limits the picker to rule collections and applies read policy to rows and total', async () => {
    const { authz, call } = fixture();
    const db = databaseHost(authz.database)!;
    const findMany = vi.fn(async () => [{ id: '1', title: 'Visible' }]);
    const count = vi.fn(async () => 1);
    const withPolicy = vi.fn(() => ({ findMany, count }));
    Object.assign(db, {
      describe: async (name: string) => ({ name, fields: ['id', 'title'] }),
      connection: { repository: () => ({ withPolicy, findMany, count }) },
    });
    const policy = {
      create: false,
      update: false,
      delete: false,
      read: { scope: true, fields: ['id', 'title'], relations: false },
    } as const;
    vi.spyOn(authz.database, 'policyFor').mockResolvedValue(policy);
    expect((await call(PATH + '/records/private')).status).toBe(404);
    expect(withPolicy).not.toHaveBeenCalled();
    const result = await call(PATH + '/records/orders');
    expect(await result.json()).toMatchObject({
      data: [{ id: '1', label: 'Visible' }],
      meta: { total: 1 },
    });
    expect(withPolicy).toHaveBeenCalledWith(policy);
    expect(count).toHaveBeenCalled();
  });
  it('maps both generations of settings IDs to the same rule actions', () => {
    const { authz } = fixture();
    for (const id of ['authorization.default-access', SETTINGS.id]) {
      for (const [action, expected] of [
        ['read', 'view'],
        ['update', 'edit'],
        ['create', 'create'],
        ['delete', 'delete'],
      ]) {
        expect(
          authz.resources.normalize({
            resource: { type: 'settings', id },
            action,
          }),
        ).toEqual({ resource: SETTINGS, action: expected });
      }
    }
  });

  it('rejects unsupported scopes before creating or replacing a default', async () => {
    const { call, json, store } = fixture();
    const actions = [
      {
        action: 'read',
        selection: { type: 'recordAccess', key: 'recordsICreated' },
      },
    ];
    const create = await call(PATH, json('POST', { ...rule, actions }));
    expect(store.rules.size).toBe(0);
    expect((await call(PATH, json('POST', rule))).status).toBe(201);
    const update = await call(
      `${PATH}/${rule.key}`,
      json('PATCH', { actions }),
    );
    for (const response of [create, update]) {
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: {
          reason: 'INVALID_AUTHORIZATION_INPUT',
          fieldViolations: [{ field: 'actions.0.selection.key' }],
        },
      });
    }
    expect(await store.get(rule.key)).toEqual(rule);
  });

  it('registers its settings item and service', () => {
    const { authz } = fixture();
    expect(authz.resources.projection(SETTINGS.id)).toMatchObject({
      actions: [
        expect.not.objectContaining({ risk: expect.anything() }),
        ...['create', 'edit', 'delete'].map((name) =>
          expect.objectContaining({ name, risk: 'high' }),
        ),
      ],
    });
    expect(authz.ui.placementOf(SETTINGS)).toEqual({
      section: 'authorization',
      order: 10,
    });
    expect('defaultAccess' in authz).toBe(true);
  });

  it('gates every route on its own settings item', async () => {
    const { call, require } = fixture();
    for (const path of [PATH, `${PATH}/options`]) {
      expect((await call(path)).status).toBe(200);
      expect(require).toHaveBeenLastCalledWith({
        resource: SETTINGS,
        action: 'view',
      });
    }
    // `orders` is registered for authorization but no database holds it, so it has no records to page.
    const records = await call(`${PATH}/records/orders`);
    expect(records.status).toBe(404);
    await expect(records.json()).resolves.toMatchObject({
      error: { reason: 'COLLECTION_NOT_FOUND', domain: 'authorization' },
    });
    expect(require).toHaveBeenLastCalledWith({
      resource: SETTINGS,
      action: 'view',
    });
    expect((await call(`${PATH}/subjects/user`)).status).toBe(404);
    expect(
      (await call(`${PATH}/subjects/user/resolve`, { method: 'POST' })).status,
    ).toBe(404);
  });

  it('answers 403 when the settings check fails, before reading the body', async () => {
    const { call, json } = fixture(false);
    expect((await call(PATH)).status).toBe(403);
    expect((await call(`${PATH}/options`)).status).toBe(403);
    expect((await call(PATH, json('POST', { unknown: true }))).status).toBe(
      403,
    );
  });

  it('creates, lists, updates and deletes a rule with settings checks', async () => {
    const { call, json, require, store } = fixture();

    expect((await call(PATH, json('POST', rule))).status).toBe(201);
    expect(require).toHaveBeenLastCalledWith({
      resource: SETTINGS,
      action: 'create',
    });
    expect(await (await call(PATH)).json()).toEqual({
      data: [rule],
      meta: { total: 1 },
    });
    const updated = {
      ...rule,
      actions: [{ action: 'read', selection: selection.records(['o2']) }],
    };
    expect(
      (await call(`${PATH}/orders-rule`, json('PATCH', updated))).status,
    ).toBe(200);
    expect(require).toHaveBeenLastCalledWith({
      resource: SETTINGS,
      action: 'edit',
    });
    expect((await call(`${PATH}/missing`, json('PATCH', updated))).status).toBe(
      404,
    );
    expect(
      (await call(`${PATH}/orders-rule`, { method: 'DELETE' })).status,
    ).toBe(204);
    const gone = await call(`${PATH}/orders-rule`, { method: 'DELETE' });
    expect(gone.status).toBe(404);
    await expect(gone.json()).resolves.toMatchObject({
      error: {
        status: 'NOT_FOUND',
        reason: 'RULE_NOT_FOUND',
        domain: 'authorization',
      },
    });
    expect(require).toHaveBeenLastCalledWith({
      resource: SETTINGS,
      action: 'delete',
    });
    expect(store.rules.size).toBe(0);
  });

  it('rejects malformed rules and rules outside the model', async () => {
    const { call, json } = fixture();
    const malformed = await call(
      PATH,
      json('POST', { resource: { type: 'x', id: 'y' } }),
    );
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({
      error: { status: 'INVALID_ARGUMENT', reason: 'INVALID_INPUT' },
    });
    expect(
      (await call(PATH, json('POST', { ...rule, subjects: [] }))).status,
    ).toBe(400);
    expect(
      (
        await call(
          PATH,
          json('POST', {
            ...rule,
            resource: { type: 'database.collection', id: 'invoices' },
          }),
        )
      ).status,
    ).toBe(400);
  });

  it('answers 409 for a second rule on the same resource', async () => {
    const { call, json, store } = fixture();
    expect((await call(PATH, json('POST', rule))).status).toBe(201);
    const second = await call(PATH, json('POST', { ...rule, key: 'again' }));
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({
      error: {
        status: 'ALREADY_EXISTS',
        reason: 'DEFAULT_ACCESS_CONFLICT',
        domain: 'authorization',
      },
    });
    // Updating the rule in place, even under a new key, is not a conflict.
    expect(
      (
        await call(
          `${PATH}/orders-rule`,
          json('PATCH', { ...rule, key: 'orders-renamed' }),
        )
      ).status,
    ).toBe(200);
    expect([...store.rules.keys()]).toEqual(['orders-renamed']);
  });
  it('refuses a key another rule already uses, on create and on rename', async () => {
    const { call, json, store, authz } = fixture();
    authz.database.collections.add({ name: 'invoices', title: 'Invoices' });
    expect((await call(PATH, json('POST', rule))).status).toBe(201);
    const second = {
      ...rule,
      key: 'second-rule',
      resource: { type: 'database.collection', id: 'invoices' },
    };
    expect((await call(PATH, json('POST', second))).status).toBe(201);
    for (const response of [
      await call(PATH, json('POST', rule)),
      await call(`${PATH}/second-rule`, json('PATCH', { key: rule.key })),
    ]) {
      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({
        error: {
          status: 'ALREADY_EXISTS',
          reason: 'RULE_ALREADY_EXISTS',
          domain: 'authorization',
          metadata: { key: rule.key },
        },
      });
    }
    expect([...store.rules.keys()].sort()).toEqual([
      'orders-rule',
      'second-rule',
    ]);
    // Keeping its own key is not a conflict.
    expect(
      (await call(`${PATH}/second-rule`, json('PATCH', { key: 'second-rule' })))
        .status,
    ).toBe(200);
  });

  it('answers a unique-constraint violation from the store as the same conflict', async () => {
    const { call, json, store } = fixture();
    store.create = async () => {
      throw Object.assign(new Error('duplicate key value'), { code: '23505' });
    };
    const response = await call(PATH, json('POST', rule));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { reason: 'RULE_ALREADY_EXISTS' },
    });
  });

  it('refuses the keys of its fixed route segments, on create and on rename', async () => {
    const { call, json } = fixture();
    expect((await call(PATH, json('POST', rule))).status).toBe(201);
    for (const key of ['options', 'subjects', 'records'])
      for (const response of [
        await call(PATH, json('POST', { ...rule, key })),
        await call(`${PATH}/orders-rule`, json('PATCH', { key })),
      ]) {
        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toMatchObject({
          error: {
            reason: 'INVALID_INPUT',
            fieldViolations: [expect.objectContaining({ field: 'key' })],
          },
        });
      }
  });

  it('names the offending field when the model refuses a rule', async () => {
    const { call, json } = fixture();
    const unknownCollection = await call(
      PATH,
      json('POST', {
        ...rule,
        resource: { type: 'database.collection', id: 'missing' },
      }),
    );
    expect(unknownCollection.status).toBe(400);
    await expect(unknownCollection.json()).resolves.toMatchObject({
      error: {
        reason: 'INVALID_AUTHORIZATION_INPUT',
        domain: 'authorization',
        fieldViolations: [
          { field: 'resource.id', description: expect.any(String) },
        ],
      },
    });
    const scopeKey = await call(
      PATH,
      json('POST', {
        ...rule,
        actions: [{ ...rule.actions[0], scopeKey: 'orders' }],
      }),
    );
    await expect(scopeKey.json()).resolves.toMatchObject({
      error: { fieldViolations: [{ field: 'actions.0.scopeKey' }] },
    });
  });

  it('publishes one independently guarded endpoint for each ejectable operation', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
    const { app } = fixture(true, true);
    for (const [operationId, file] of Object.entries(
      metadata.nocobase.ejectable.server,
    )) {
      const { default: contribution } = (await import('../' + file)) as {
        default: AppApiRouteContribution<AppPluginApplication>;
      };
      expect(plugin.routes).toContain(contribution);
      const router = await contribution.createRouter(app);
      const declarations = inspectApiRoutes(router, '');
      expect(declarations).toEqual([expect.objectContaining({ operationId })]);
      const { method, path } = declarations[0];
      const response = await router.request(path.replace(/:[^/]+/g, 'test'), {
        method,
      });
      expect({ operationId, status: response.status }).toEqual({
        operationId,
        status: 401,
      });
    }
  });

  it('refuses an API key even with an unrestricted credential scope before validating input', async () => {
    const { mounted } = fixture();
    const api = await mounted;
    const routes = inspectApiRoutes(api, '');
    expect(routes).toHaveLength(6);
    for (const { method, path } of routes) {
      const response = await api.request(path.replace(/:[^/]+/g, 'test'), {
        method,
        headers: { 'x-api-key': 'test' },
      });
      expect(response.status).toBe(403);
    }
  });
  it('declares its routes for the API document', async () => {
    const { mounted } = fixture();
    const docs = new ApiDocsService();
    docs.attach({
      api: await mounted,
      describe: () => ({ info: { title: 'Test', version: '1.0.0' } }),
    });
    expect(findUndeclaredApiRoutes(docs)).toEqual([]);

    const document = await docs.getDocument();
    const operations = Object.entries(document.paths ?? {})
      .filter(([path]) => path.startsWith('/api/authorization/defaultAccess'))
      .flatMap(([, item]) =>
        Object.values(item ?? {}).map(
          (operation) => (operation as { operationId?: string }).operationId,
        ),
      )
      .sort();
    expect(operations).toEqual(
      [
        'authorizationCreateDefaultAccessRule',
        'authorizationDeleteDefaultAccessRule',
        'authorizationListDefaultAccessRuleOptions',
        'authorizationListDefaultAccessRuleRecords',
        'authorizationListDefaultAccessRules',
        'authorizationUpdateDefaultAccessRule',
      ].sort(),
    );
    expect(
      document.paths?.['/api/authorization/defaultAccess']?.post?.tags,
    ).toEqual(['Authorization']);
    expect(document.components?.schemas).toHaveProperty(
      'AuthorizationDefaultAccessRule',
    );
  });
});
