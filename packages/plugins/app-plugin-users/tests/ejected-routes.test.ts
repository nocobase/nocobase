import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { selection } from '@nocobase/authorization/core';
import {
  defineDefaultAccessRule,
  type DefaultAccessAuthorizationApi,
} from '@nocobase/authorization/default-access';
import {
  defineSharingRule,
  type SharingRulesAuthorizationApi,
} from '@nocobase/authorization/sharing-rules';
import {
  defineRestrictionRule,
  type RestrictionRulesAuthorizationApi,
} from '@nocobase/authorization/restriction-rules';
import { USERS_ACTIONS } from '../shared/access.js';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import {
  Auth,
  authenticationToken,
  createUserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  createAppAuthorization,
  authorizationOptions,
} from '@nocobase/app-plugin-authorization';
import usersPlugin, {
  createUserManagementService,
  createUserRoleScopeRegistry,
  userRoleScopeRegistryToken,
  userManagementServiceToken,
} from '@nocobase/app-plugin-users/server';
import {
  actorOf,
  handleUsersApiError,
  requireSignIn,
  requireUserPermission,
  submitUserChange,
} from '@nocobase/app-plugin-users/server/route-kit';
import {
  Application,
  type ApplicationConfig,
} from '@nocobase/app-server/application';
import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import {
  mutationDigest,
  repositoryIdempotencyToken,
} from '@nocobase/app-server/router';
import {
  createTestDatabase,
  requestOverriddenApiRoutesAnonymously,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { Hono, type MiddlewareHandler } from 'hono';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { UsersProvider } from '../server/providers/users.js';
import {
  usersMigrations,
  authenticationMigrations,
  authorizationMigrations,
} from './fixtures/migrations.js';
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
      migrations: [
        authenticationMigrations,
        authorizationMigrations,
        usersMigrations,
        ...['default-access', 'sharing-rules', 'restriction-rules'].map(
          (kind) => ({
            packageName: '@nocobase/app-plugin-authz-' + kind,
            directory: path.resolve(
              packageRoot,
              '../app-plugin-authz-' + kind + '/database/migrations',
            ),
          }),
        ),
      ],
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
    app = new Application<ApplicationConfig>({
      config,
      paths: createAppPaths({ rootDir: packageRoot }),
    });
    const { container } = app;
    container.instance(databaseManagerToken, database);
    container.instance(authenticationToken, {
      sendVerificationEmail: () => Promise.resolve(),
      optional: (): MiddlewareHandler => (_context, next) => next(),
      // Signed in as the user named by the request, as a session cookie would.
      required: (): MiddlewareHandler => async (context, next) => {
        if (!context.req.header('x-test-user'))
          return context.json({ error: { status: 'UNAUTHENTICATED' } }, 401);
        context.set('auth', {
          user: { id: context.req.header('x-test-user') },
        });
        await next();
      },
    } as unknown as Auth);
    const authz = createAppAuthorization({
      connection,
      config: {
        plugins: [defaultAccess(), sharingRules(), restrictionRules()],
      },
    });
    container.instance(authorizationToken, authz);
    const roleScopes = createUserRoleScopeRegistry();
    container.instance(userRoleScopeRegistryToken, roleScopes);
    await new UsersProvider(app).boot();
    await authz.permissionSets.create({ key: 'root', grants: [] });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: 'admin-1' },
      permissionSet: 'root',
    });
    authz.use(async (request, next) => {
      if (request.http.req.header('x-test-key'))
        request.keyScope = {
          keyId: 'admin-key',
          permissions: null,
          allows: () => true,
          objects: () => 'all',
        };
      await next();
    });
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
        roleScopes,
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
  const request = async (path: string, init?: RequestInit) =>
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

  if (!receipts)
    it('offers only user scopes supported by live directory attributes in role and rule editors', async () => {
      const authz = app.container.resolve(authorizationToken);
      const choices = async (rules: boolean) => {
        const catalog = await authorizationOptions(authz, { rules });
        const users = catalog.sections
          .flatMap((section) =>
            section.subsections.flatMap((sub) => sub.resources),
          )
          .find(
            (resource) =>
              resource.type === 'resource' && resource.id === 'users',
          );
        const keys = catalog.recordAccess
          .map(({ key }) => key)
          .filter((key) => key.startsWith('users.'))
          .sort();
        expect(
          users?.dataScopes?.view?.[0]?.recordAccess
            .filter((key) => key.startsWith('users.'))
            .sort(),
        ).toEqual(keys);
        return keys;
      };
      expect(await choices(false)).toEqual(['users.self']);
      const account = await create('Member');
      expect(await choices(true)).toEqual(['users.self']);
      const update = fixture.connection.query
        .updateTable('user')
        .where('id', '=', account.id);
      await update.set({ departmentId: 'sales' }).execute();
      expect(await choices(false)).toEqual([
        'users.myDepartment',
        'users.self',
      ]);
      await update.set({ level: 'executive' }).execute();
      expect(await choices(true)).toEqual([
        'users.myDepartment',
        'users.nonProtected',
        'users.self',
      ]);
      await update
        .set({ departmentId: null, level: 'member', isProtected: true })
        .execute();
      expect(await choices(true)).toEqual(['users.nonProtected', 'users.self']);
      await update.set({ deletedAt: new Date() }).execute();
      expect(await choices(false)).toEqual(['users.self']);
    });

  if (!receipts)
    it('combines user rule layers in SQL and rejects a protected password reset before changing the account', async () => {
      const authz = app.container.resolve(authorizationToken);
      const rules = authz as typeof authz &
        DefaultAccessAuthorizationApi &
        SharingRulesAuthorizationApi &
        RestrictionRulesAuthorizationApi;
      const actor = await create('Operator');
      const peer = await create('Colleague');
      const extra = await create('Shared');
      const blocked = await create('Protected');
      const executive = await create('Executive');
      const outsider = await create('Outsider');
      const query = fixture.connection.query;
      const principal = { type: 'user', id: actor.id };
      const resource = { type: 'resource', id: 'users' } as const;
      const list = async (id = actor.id) =>
        request('/users', { headers: { 'x-test-user': id } });
      const reset = async (id: string) =>
        request('/users/' + id + '/resetPassword', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-test-user': actor.id,
          },
          body: JSON.stringify({ password: 'new-test-password' }),
        });
      const sets = authz.permissionSets;
      await sets.create({
        key: 'operator',
        grants: [
          {
            resource,
            actions: ['view', 'resetPassword'].map((action) => ({
              action,
              policy: {
                type: 'composite',
                scopes: { user: 'users.myDepartment' },
              },
            })),
          },
        ],
      });
      await sets.assign({ subject: principal, permissionSet: 'operator' });
      // An empty department is a valid configured scope, distinct from no positive scope.
      expect(await (await list()).json()).toMatchObject({
        data: [],
        meta: { total: 0 },
      });
      const defaults = defineDefaultAccessRule('self', resource)
        .scope('view', 'user', selection.recordAccess('users.self'))
        .build();
      await rules.defaultAccess.create(defaults);
      const system = () =>
        authz.for({
          principal,
          keyScope: {
            keyId: 'service',
            personless: true,
            permissions: null,
            allows: () => true,
            objects: () => 'all',
          },
        });
      // Neither a personal role scope nor a personal default supplies a system key with a positive scope.
      await expect(system().policy(USERS_ACTIONS.view)).rejects.toMatchObject({
        status: 403,
        decision: {
          reasons: expect.arrayContaining([
            expect.objectContaining({ code: 'NO_RECORD_ACCESS' }),
          ]),
        },
      });
      expect(await (await list()).json()).toMatchObject({
        data: [{ id: actor.id }],
      });
      await query
        .updateTable('user')
        .set({ departmentId: 'engineering' })
        .where('id', 'in', [actor.id, peer.id, blocked.id])
        .execute();
      await query
        .updateTable('user')
        .set({ level: 'executive' })
        .where('id', '=', executive.id)
        .execute();
      await query
        .updateTable('user')
        .set({ isProtected: true })
        .where('id', '=', blocked.id)
        .execute();
      await rules.sharingRules.create(
        defineSharingRule('cross-team', resource)
          .subjects(principal, { type: 'user', id: outsider.id })
          .scope('view', 'user', selection.records([extra.id, executive.id]))
          .build(),
      );
      await rules.restrictionRules.create(
        defineRestrictionRule('protect', resource)
          .subjects(principal)
          .scope('view', 'user', selection.recordAccess('users.nonProtected'))
          .scope(
            'resetPassword',
            'user',
            selection.recordAccess('users.nonProtected'),
          )
          .build(),
      );
      expect((await list(outsider.id)).status).toBe(403);
      const page = await (await list()).json();
      expect(page).toMatchObject({ meta: { total: 3 } });
      expect(page.data.map((row: { id: string }) => row.id).sort()).toEqual(
        [actor.id, peer.id, extra.id].sort(),
      );
      expect((await reset(blocked.id)).status).toBe(404);
      expect((await reset(peer.id)).status).toBe(204);
      const policy = await system().policy(USERS_ACTIONS.view);
      const matches = await fixture.connection
        .repository('user')
        .withPolicy(policy)
        .findMany();
      expect(matches.map((row) => row.id)).toEqual([extra.id]);
    });

  if (receipts)
    it('keeps passwords out of fast digests and detects changed passwords on retry', async () => {
      const submit = async (
        path: string,
        input: Record<string, string>,
        status: number,
      ) => {
        const key = `${Date.now()}.${randomUUID()}`;
        const post = (body: object) =>
          request(path, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-test-user': 'admin-1',
              'idempotency-key': key,
            },
            body: JSON.stringify(body),
          });
        const first = await post(input);
        expect(first.status).toBe(status);
        const replay = await post(input);
        expect(replay.status).toBe(status);
        expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
        const conflict = await post({
          ...input,
          password: 'different-password',
        });
        expect(conflict.status).toBe(409);
        expect(await conflict.json()).toMatchObject({
          error: { reason: 'OPERATION_CONFLICT' },
        });
        const row = await fixture.connection.query
          .selectFrom('mutationReceipts')
          .select(['digest', 'result'])
          .where(
            'id',
            '=',
            mutationDigest(['admin-1', 'POST /api' + path, key]),
          )
          .executeTakeFirstOrThrow();
        expect(row.digest).not.toBe(mutationDigest(input));
        expect(JSON.stringify(row)).not.toContain(input.password);
        return first;
      };
      const created = await submit(
        '/users',
        {
          name: 'Receipt',
          email: 'receipt@example.test',
          password: 'initial-test-password',
        },
        201,
      );
      const { data } = await created.json();
      await submit(
        '/users/' + data.id + '/resetPassword',
        { password: 'replacement-test-password' },
        204,
      );
    });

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

  it('only runs unfiltered legacy list and detail queries for full directory access', async () => {
    const ann = await create('Ann');
    await create('Bob');
    const sets = app.container.resolve(authorizationToken).permissionSets;
    for (const key of ['directory', 'limited']) {
      const scope =
        key === 'directory' ? 'allRecords' : { type: 'records', ids: [ann.id] };
      await sets.create({
        key,
        grants: [
          {
            resource: { type: 'resource', id: 'users' },
            actions: (key === 'directory' ? ['view'] : ['view', 'edit']).map(
              (action) => ({
                action,
                policy: { type: 'composite', scopes: { user: scope } },
              }),
            ),
          },
        ],
      });
      await sets.assign({
        subject: { type: 'user', id: key },
        permissionSet: key,
      });
    }

    // Old copies call the service without passing a repository policy.
    const users = app.container.resolve(userManagementServiceToken);
    for (const read of ['read', ['read'], ['update', 'read']]) {
      let queries = 0;
      const router = new Hono()
        .onError(handleUsersApiError)
        .get(
          '/users',
          requireSignIn(app.container, { scopedKeys: true }),
          requireUserPermission(read, '*'),
          async (context) => {
            queries++;
            return context.json({ data: (await users.list()).items });
          },
        )
        .get(
          '/users/:userId',
          requireSignIn(app.container, { scopedKeys: true }),
          requireUserPermission(read),
          async (context) => {
            queries++;
            return context.json({
              data: await users.get(context.req.param('userId')),
            });
          },
        );
      const get = (user: string, path: string) =>
        router.request(path, { headers: { 'x-test-user': user } });
      // Even the visible account must not reach the unfiltered detail handler.
      for (const user of ['limited', 'no-access']) {
        expect((await get(user, '/users')).status).toBe(403);
        expect((await get(user, '/users/' + ann.id)).status).toBe(403);
      }
      expect(queries).toBe(0);
      for (const user of ['admin-1', 'directory']) {
        const list = await get(user, '/users');
        const detail = await get(user, '/users/' + ann.id);
        expect(list.status).toBe(200);
        expect((await list.json()).data).toHaveLength(2);
        expect(detail.status).toBe(200);
        expect(await detail.json()).toMatchObject({
          data: { id: ann.id, name: 'Ann' },
        });
      }
    }
  });

  // The application's create and update copies still use requireUserPermission.
  it('keeps the original ejected write guards scoped to the caller and target', async () => {
    const ann = await create('Ann');
    const bob = await create('Bob', '+1 555 0101');
    const sets = app.container.resolve(authorizationToken).permissionSets;
    await sets.create({
      key: 'editor',
      grants: [
        {
          resource: { type: 'resource', id: 'users' },
          actions: [
            {
              action: 'view',
              policy: { type: 'composite', scopes: { user: 'allRecords' } },
            },
            ...['edit', 'disable'].map((action) => ({
              action,
              policy: {
                type: 'composite',
                scopes: { user: { type: 'records', ids: [ann.id] } },
              },
            })),
          ],
        },
      ],
    });
    await sets.assign({
      subject: { type: 'user', id: 'editor' },
      permissionSet: 'editor',
    });
    const headers = (key = false) => ({
      'content-type': 'application/json',
      'x-test-user': key ? 'admin-1' : 'editor',
      ...(key ? { 'x-test-key': 'yes' } : {}),
      ...(receipts
        ? { 'idempotency-key': Date.now() + '.' + randomUUID() }
        : {}),
    });
    const patch = (id: string, key = false) =>
      request('/users/' + id, {
        method: 'PATCH',
        headers: headers(key),
        body: JSON.stringify({ name: 'Changed', phone: '+1 555 0199' }),
      });
    expect((await patch(bob.id)).status).toBe(403);
    expect(await (await send('GET', '/users/' + bob.id)).json()).toMatchObject({
      data: { name: 'Bob', phone: '+1 555 0101' },
    });
    const changed = await patch(ann.id);
    expect(changed.status).toBe(200);
    expect(await changed.json()).toMatchObject({
      data: { name: 'Changed', phone: '+1 555 0199' },
    });
    // A key given the action changes whom its holder may.
    expect((await patch(ann.id, true)).status).toBe(200);

    // Single-action copies submit immediately, without authorizeUserUpdate.
    const router = new Hono()
      .onError(handleUsersApiError)
      .post(
        '/users/:userId/disable',
        requireSignIn(app.container),
        requireUserPermission('disable'),
        async (context) => {
          const user = await submitUserChange(
            app.container,
            context,
            null,
            (users) =>
              users.disable(context.req.param('userId'), actorOf(context)),
          );
          return context.json({ data: user });
        },
      );
    const disable = (id: string, key = false) =>
      router.request('/users/' + id + '/disable', {
        method: 'POST',
        headers: headers(key),
      });
    expect((await disable(bob.id)).status).toBe(403);
    expect((await disable(ann.id, true)).status).toBe(200);
    expect((await disable(ann.id)).status).toBe(200);
    expect(await (await send('GET', '/users/' + bob.id)).json()).toMatchObject({
      data: { disabledAt: null },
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
