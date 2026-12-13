import { randomUUID } from 'node:crypto';
import path from 'node:path';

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
import { Application } from '@nocobase/app-server/application';
import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import { repositoryIdempotencyToken } from '@nocobase/app-server/router';
import {
  createTestDatabase,
  requestOverriddenApiRoutesAnonymously,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import type { MiddlewareHandler } from 'hono';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { authenticationMigrations } from './fixtures/migrations.js';
import usersCreateUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/create.js';
import usersGetUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/get.js';
import usersListUsers from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/list.js';
import usersUpdateUser from './fixtures/phone-app/server/overrides/@nocobase/app-plugin-users/routes/users/update.js';

const packageRoot = path.resolve(import.meta.dirname, '..');

// An application that ejected the list, get, create and update routes and changed its copies to read and write a
// `phone` it keeps in a table of its own, registered the way its `server/overrides/index.ts` registers them: as the
// application's `apiRouteOverrides`, each replacing the plugin's endpoint in place. The copies import only the plugin's
// public entries; this proves the route kit is enough to extend validation, documentation and responses, and to write
// in the transaction of the user change.
describe.each([
  { receipts: false, mode: 'without operation receipts' },
  { receipts: true, mode: 'with operation receipts' },
])('ejected user routes that add a phone, $mode', ({ receipts }) => {
  let fixture: TestDatabase;
  let app: Application;

  beforeEach(async () => {
    fixture = await createTestDatabase({
      template: true,
      migrations: [authenticationMigrations],
    });
    const database = fixture.database;
    const builder = database.builder();
    // The application's own table keyed by user id; a phone belongs to one user at most.
    await builder.createCollection('userProfiles', (collection) => {
      collection.string('userId', { length: 64 }).primary().notNull();
      collection.string('phone', { length: 32 }).nullable();
      collection.unique(['phone']);
    });
    await builder.createCollection('mutationReceipts', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('digest', { length: 64 }).notNull();
      collection.json('result').nullable();
      collection.datetime('expiresAt').notNull();
    });
    const connection = database.connection();
    const config = new AppConfig();
    await config.loadAll();
    app = new Application({
      config,
      paths: createAppPaths({ rootDir: packageRoot }),
    });
    const { container } = app;
    container.instance(databaseManagerToken, database);
    container.instance(authenticationToken, {
      optional: (): MiddlewareHandler => (_context, next) => next(),
      // Signed in as admin-1 when the request says so, as a session cookie would.
      required: (): MiddlewareHandler => async (context, next) => {
        if (!context.req.header('x-test-user'))
          return context.json({ error: { status: 'UNAUTHENTICATED' } }, 401);
        context.set('auth', { user: { id: 'admin-1' } });
        await next();
      },
    } as unknown as Auth);
    container.instance(authorizationToken, {
      guard: () => async (_context, next) => next(),
      middleware: (): MiddlewareHandler => async (context, next) => {
        context.set('authz', {
          identity: { principal: { type: 'user', id: 'admin-1' } },
          policy: () =>
            Promise.resolve({
              read: true,
              update: true,
              create: true,
              delete: true,
            }),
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
    app.addRuntimeContributions({
      plugins: {
        appPackageName: '@acme/app',
        plugins: [
          {
            definition: defineServerPlugin({
              baseDir: packageRoot,
              packageName: '@nocobase/app-plugin-users',
              routes: usersPlugin.routes,
            }),
            metadata: {
              packageName: '@nocobase/app-plugin-users',
              baseDir: packageRoot,
              version: 'test',
              rootDir: packageRoot,
              jobLocations: [],
            },
          },
        ],
      },
      serviceProviders: [],
      routes: [],
      apiRouteOverrides: [
        usersListUsers,
        usersCreateUser,
        usersGetUser,
        usersUpdateUser,
      ],
    });
    await app.start();
  });
  afterEach(async () => {
    await app.shutdown();
    await fixture.destroy();
  });

  const send = (method: string, path: string, body?: unknown) =>
    request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-test-user': 'admin-1',
        ...(receipts && method !== 'GET'
          ? { 'idempotency-key': `${Date.now()}.${randomUUID()}` }
          : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const request = (path: string, init?: RequestInit) =>
    app.fetch(new Request(`http://localhost/api${path}`, init));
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

  it('treats an empty phone, as the form sends for an empty input, as none', async () => {
    const response = await send('POST', '/users', {
      name: 'Ann',
      email: 'ann@example.test',
      password: 'synthetic-password',
      phone: '',
    });
    expect(response.status).toBe(201);
    const { data: ann } = (await response.json()) as {
      data: { id: string; phone: string | null };
    };
    expect(ann.phone).toBeNull();
    expect(await (await send('GET', `/users/${ann.id}`)).json()).toMatchObject({
      data: { phone: null },
    });
  });

  it('keeps the phone when an update leaves it out, and clears it with an empty value or null', async () => {
    const ann = await create('Ann', '+1 555 0100');
    const phoneAfter = async (body: Record<string, unknown>) => {
      const response = await send('PATCH', `/users/${ann.id}`, body);
      expect(response.status).toBe(200);
      const { data } = (await response.json()) as {
        data: { phone: string | null };
      };
      const stored = (await (await send('GET', `/users/${ann.id}`)).json()) as {
        data: { phone: string | null };
      };
      expect(stored.data.phone).toBe(data.phone);
      return data.phone;
    };

    expect(await phoneAfter({ name: 'Ann Lee' })).toBe('+1 555 0100');
    expect(await phoneAfter({ phone: '' })).toBeNull();
    expect(await phoneAfter({ phone: '+1 555 0199' })).toBe('+1 555 0199');
    expect(await phoneAfter({ phone: null })).toBeNull();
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
  it('replaces the four plugin endpoints in place, the plugin still answering the fixed path before /users/:userId', async () => {
    expect(app.overriddenApiRoutes).toEqual(
      [
        ['GET', '/users'],
        ['POST', '/users'],
        ['GET', '/users/:userId'],
        ['PATCH', '/users/:userId'],
      ].map(([method, path]) => ({
        method,
        path,
        owner: '@acme/app',
        provider: '@nocobase/app-plugin-users',
      })),
    );
    // Registered before `/users/:userId` by the plugin: still matched first, so it is not read as a user named options.
    const options = await send('GET', '/users/options');
    expect(options.status).toBe(200);
    expect(await options.json()).toMatchObject({
      data: { roleScopes: expect.any(Array) },
    });
  });

  it('answers an anonymous request to every override with 401', async () => {
    const answered = await requestOverriddenApiRoutesAnonymously({
      application: app,
      request,
    });
    expect(answered).toHaveLength(4);
    expect(answered.filter(({ status }) => status !== 401)).toEqual([]);
  });
});
