import { randomUUID } from 'node:crypto';

import {
  Auth,
  authenticationToken,
  createUserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import usersPlugin, {
  createUserManagementService,
  createUserRoleScopeRegistry,
  userManagementServiceToken,
} from '@nocobase/app-plugin-users/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  repositoryIdempotencyToken,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono, type MiddlewareHandler } from 'hono';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { authenticationMigrations } from './fixtures/migrations.js';
import usersCreateUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/create.js';
import usersGetUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/get.js';
import usersListUsers from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/list.js';
import usersUpdateUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/update.js';

// An application that ejected the list, get, create and update routes and changed its copies to read and write a
// `phone` it keeps in a table of its own. The copies import only the plugin's public entries; this proves the route kit
// is enough to extend validation, documentation and responses, and to write in the transaction of the user change.
describe.each([
  { receipts: false, mode: 'without operation receipts' },
  { receipts: true, mode: 'with operation receipts' },
])('ejected user routes that add a phone, $mode', ({ receipts }) => {
  let fixture: TestDatabase;
  let api: Hono;

  beforeEach(async () => {
    fixture = await createTestDatabase({
      template: true,
      migrations: [authenticationMigrations],
    });
    const database = fixture.database;
    const builder = database.builder();
    await builder.createCollection('userPhones', (collection) => {
      collection.string('userId', { length: 64 }).primary().notNull();
      collection.string('phone', { length: 32 }).notNull();
      collection.unique(['phone']);
    });
    await builder.createCollection('mutationReceipts', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('digest', { length: 64 }).notNull();
      collection.json('result').nullable();
      collection.datetime('expiresAt').notNull();
    });
    const connection = database.connection();
    const container = new ServiceContainer();
    container.instance(databaseManagerToken, database);
    container.instance(authenticationToken, {
      optional: (): MiddlewareHandler => (_context, next) => next(),
      required: (): MiddlewareHandler => async (context, next) => {
        context.set('auth', { user: { id: 'admin-1' } });
        await next();
      },
    } as unknown as Auth);
    container.instance(authorizationToken, {
      middleware: (): MiddlewareHandler => async (context, next) => {
        context.set('authz', {
          identity: { principal: { type: 'user', id: 'admin-1' } },
          require: () => Promise.resolve(),
        });
        await next();
      },
    } as unknown as Authorization);
    container.instance(
      userManagementServiceToken,
      createUserManagementService({
        database,
        users: createUserAdministrationService({
          connection,
          auth: new Auth({
            connection,
            secret: 'ejected-routes-test-secret-at-least-32-characters',
            baseURL: 'http://example.test',
          }),
        }),
        roleScopes: createUserRoleScopeRegistry(),
      }),
    );
    if (receipts)
      container.instance(repositoryIdempotencyToken, {
        required: true,
        principal: () => 'admin-1',
      });
    api = await mountWithOverrides(
      {
        appName: 'test',
        publicBasePath: '',
        config: {} as AppPluginApplication['config'],
        paths: {} as AppPluginApplication['paths'],
        router: new Hono(),
        container,
      },
      [usersListUsers, usersCreateUser, usersGetUser, usersUpdateUser],
    );
  });
  afterEach(() => fixture.destroy());

  const send = (method: string, path: string, body?: unknown) =>
    api.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(receipts && method !== 'GET'
          ? { 'idempotency-key': `${Date.now()}.${randomUUID()}` }
          : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const create = async (name: string, phone?: string) => {
    const response = await send('POST', '/users', {
      name,
      email: `${name.toLowerCase()}@example.test`,
      password: 'synthetic-password',
      ...(phone ? { phone } : {}),
    });
    expect(response.status).toBe(201);
    return ((await response.json()) as { data: { id: string } }).data;
  };

  it('creates a user with a phone and returns it from the list and the user', async () => {
    const response = await send('POST', '/users', {
      name: 'Ann',
      email: 'ann@example.test',
      password: 'synthetic-password',
      phone: '+1 555 0100',
    });
    expect(response.status).toBe(201);
    const { data: ann } = (await response.json()) as {
      data: { id: string; phone: string };
    };
    expect(ann).toMatchObject({ name: 'Ann', phone: '+1 555 0100' });
    const bob = await create('Bob');

    const list = await send('GET', '/users?sort=name');
    expect(await list.json()).toMatchObject({
      data: [
        { id: ann.id, phone: '+1 555 0100' },
        { id: bob.id, phone: null },
      ],
      meta: { total: 2 },
    });
    expect(await (await send('GET', `/users/${ann.id}`)).json()).toMatchObject({
      data: { id: ann.id, name: 'Ann', phone: '+1 555 0100' },
    });
  });

  it('updates the phone with the profile', async () => {
    const ann = await create('Ann', '+1 555 0100');

    const response = await send('PATCH', `/users/${ann.id}`, {
      name: 'Ann Lee',
      phone: '+1 555 0199',
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: { name: 'Ann Lee', phone: '+1 555 0199' },
    });
    expect(await (await send('GET', `/users/${ann.id}`)).json()).toMatchObject({
      data: { name: 'Ann Lee', phone: '+1 555 0199' },
    });
  });

  it('rolls the profile change back when the phone write fails', async () => {
    await create('Ann', '+1 555 0100');
    const bob = await create('Bob', '+1 555 0101');

    // Ann already has this phone: the unique constraint refuses the copy's write after the profile was updated.
    const response = await send('PATCH', `/users/${bob.id}`, {
      name: 'Not committed',
      phone: '+1 555 0100',
    });

    expect(response.status).toBe(500);
    expect(await (await send('GET', `/users/${bob.id}`)).json()).toMatchObject({
      data: { name: 'Bob', phone: '+1 555 0101' },
    });
  });

  it('still rejects a field nobody added', async () => {
    const ann = await create('Ann');

    const updated = await send('PATCH', `/users/${ann.id}`, {
      nickname: 'Annie',
    });
    const created = await send('POST', '/users', {
      name: 'Bob',
      email: 'bob@example.test',
      password: 'synthetic-password',
      nickname: 'Bobby',
    });

    expect(updated.status).toBe(400);
    expect(created.status).toBe(400);
    expect(await updated.json()).toMatchObject({
      error: { reason: 'INVALID_INPUT' },
    });
  });

  it('keeps answering the routes it did not eject', async () => {
    const ann = await create('Ann', '+1 555 0100');

    const response = await send('POST', `/users/${ann.id}/disable`);

    expect(response.status).toBe(200);
    const { data } = (await response.json()) as { data: object };
    expect(data).toMatchObject({ id: ann.id, disabledAt: expect.any(String) });
    expect(data).not.toHaveProperty('phone');
  });
});

/**
 * Stands in for the application's `apiRouteOverrides` until `@nocobase/app-server` provides it, which replaces this:
 * each override is mounted in the position of the plugin route that answers the same endpoint, and that route is left
 * out. Every override must replace exactly one plugin route.
 */
async function mountWithOverrides(
  app: AppPluginApplication,
  overrides: readonly AppApiRouteContribution<AppPluginApplication>[],
): Promise<Hono> {
  const replacements = new Map<string, Hono>();
  for (const override of overrides) {
    const router = await override.createRouter(app);
    replacements.set(endpointsOf(router), router);
  }
  const api = new Hono();
  for (const contribution of usersPlugin.routes) {
    const router = await contribution.createRouter(app);
    const endpoints = endpointsOf(router);
    api.route('/', replacements.get(endpoints) ?? router);
    replacements.delete(endpoints);
  }
  expect([...replacements.keys()]).toEqual([]);
  return api;
}

function endpointsOf(router: Hono): string {
  return [
    ...new Set(router.routes.map(({ method, path }) => `${method} ${path}`)),
  ]
    .sort()
    .join('\n');
}
