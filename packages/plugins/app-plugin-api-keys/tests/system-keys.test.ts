// @vitest-environment node
import {
  inspectApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import metadata from '../package.json' with { type: 'json' };
import apiKeysPlugin from '../server/plugin.js';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  Auth,
  authenticationToken,
  createUserAdministrationService,
  type AuthEnv,
  type UserAdministrationService,
} from '@nocobase/app-plugin-authentication/server';
import authorizationPlugin, {
  authorizationToken,
  createAppAuthorization,
  type AppAuthorization,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { createMigrator, type DatabaseManager } from '@nocobase/db';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { apiKey } from '../server/api-keys.js';
import { IdleKeys, type IdleReminder } from '../server/idle.js';
import { MemberKeys } from '../server/member-keys.js';
import { mountApiKeyRoutes } from './helpers/routes.js';
import type { ApiKeysConfig } from '../server/config.js';
import { ScopedApiKeys, connectOwnKeyPolicy } from '../server/scoped-keys.js';
import { createApiKeyScopes } from '../server/scopes.js';
import { registerApiKeySettings } from '../server/settings.js';
import {
  assertSystemPermissions,
  SystemApiKeys,
  systemKeySet,
} from '../server/system-keys.js';
import {
  memberApiKeysToken,
  scopedApiKeysToken,
  systemApiKeysToken,
} from '../server/tokens.js';

const require = createRequire(import.meta.url);
const BASE_URL = 'http://localhost/api/auth';
const PASSWORD = 'password-at-least-8';
const DAY = 86_400_000;

const directory = { type: 'user', id: '*' };
const accountActions = [
  'invite',
  'create',
  'update',
  'disable',
  'delete',
  'enable',
  'assign-role',
  'reset-password',
  'revoke-sessions',
];
const orders = { type: 'settings', id: 'orders' } as const;
const readOrders = {
  grants: [{ resource: orders, actions: [{ action: 'read' }] }],
};

describe('system keys', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;
  let auth: Auth;
  let authz: AppAuthorization;
  let users: UserAdministrationService;
  let keys: ScopedApiKeys;
  /** `apiKeys` as the application's configuration would give it; the rules change by replacing it. */
  let keysConfig: ApiKeysConfig = {};
  let systemKeys: SystemApiKeys;
  let app: Hono;
  let routeApp: AppPluginApplication;
  let adminId = '';
  let memberId = '';
  let adminCookie = '';
  let memberCookie = '';

  const signIn = async (email: string) =>
    (
      await auth.handler(
        new Request(`${BASE_URL}/sign-in/email`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost',
          },
          body: JSON.stringify({ email, password: PASSWORD }),
        }),
      )
    ).headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');

  const call = (path: string, cookie: string, method = 'GET', body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: {
        cookie,
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const asKey = (secret: string, path: string) =>
    app.request(path, { headers: { 'x-api-key': secret } });

  /** Lists a set as the upgrade's seed does for a role already named in the reserved prefix. */
  const exempt = (permissionSetKey: string) =>
    database
      .connection()
      .query.insertInto('apiKeyPrefixExemptions')
      .values({ permissionSetKey, createdAt: new Date() })
      .execute();

  beforeAll(async () => {
    testDatabase = await createTestDatabase();
    database = testDatabase.database;
    for (const [packageName, directory] of [
      [
        '@nocobase/app-plugin-authentication',
        path.join(
          path.dirname(
            require.resolve('@nocobase/app-plugin-authentication/package.json'),
          ),
          'database/migrations',
        ),
      ],
      [
        '@nocobase/app-plugin-authorization',
        path.join(
          path.dirname(
            require.resolve('@nocobase/app-plugin-authorization/package.json'),
          ),
          'database/migrations',
        ),
      ],
      [
        '@nocobase/app-plugin-api-keys',
        fileURLToPath(new URL('../database/migrations', import.meta.url)),
      ],
    ] as const)
      await createMigrator({ database, packageName, directory }).latest();

    auth = new Auth({
      connection: database.connection(),
      baseURL: BASE_URL,
      secret: 'development-secret-at-least-32-characters',
      plugins: [apiKey()],
      emailAndPassword: { enabled: true },
      session: { storeSessionInDatabase: true },
    });
    users = createUserAdministrationService({
      auth,
      connection: database.connection(),
    });
    adminId = (
      await users.create({
        name: 'Ada Admin',
        email: 'ada@example.com',
        password: PASSWORD,
      })
    ).id;
    memberId = (
      await users.create({
        name: 'Max Member',
        email: 'max@example.com',
        password: PASSWORD,
      })
    ).id;

    authz = createAppAuthorization({ connection: database.connection() });
    authz.settings.add({
      id: 'orders',
      title: 'Orders',
      actions: [{ name: 'read' }, { name: 'update' }],
    });
    registerApiKeySettings(authz);
    authz.resourceTypes.add({
      type: 'user',
      actions: [
        { name: 'read', risk: 'sensitive' },
        ...accountActions.map((name) => ({ name, humanOnly: 'People only' })),
      ],
    });
    // A type without items and with an unmarked action must not get a wildcard grant.
    authz.resourceTypes.add({
      type: 'account',
      actions: [{ name: 'manage', humanOnly: 'People only' }, { name: 'read' }],
    });
    await authz.permissionSets.create({ key: 'root', grants: [] });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: adminId },
      permissionSet: 'root',
    });
    await authz.permissionSets.create({
      key: 'staff',
      grants: [authz.settings.grant('orders', ['read'])],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: memberId },
      permissionSet: 'staff',
    });

    keys = new ScopedApiKeys({
      auth,
      connection: () => database.connection(),
      scopes: createApiKeyScopes(),
      authorization: () => authz,
      config: () => keysConfig,
    });
    systemKeys = new SystemApiKeys({
      connection: () => database.connection(),
      keys,
      users: () => users,
      authorization: () => authz,
    });
    // As the plugin's provider does at boot, in every process.
    systemKeys.protectAll();
    auth.addScopedCredentialCheck(
      async (session, request) =>
        (await keys.resolve(session, request)) !== null,
    );
    authz.use(async (request, next) => {
      const session: unknown = request.http.get('auth' as never);
      const scope = await keys.credentialScope(
        session as Parameters<typeof keys.resolve>[0],
        request.http.req.raw,
      );
      if (scope) request.keyScope = scope;
      await next();
    });

    const services = new Map<unknown, unknown>([
      [authenticationToken, auth],
      [authorizationToken, authz],
      [scopedApiKeysToken, keys],
      [systemApiKeysToken, systemKeys],
      [
        memberApiKeysToken,
        new MemberKeys({ connection: () => database.connection(), keys }),
      ],
    ]);
    const host = {
      container: {
        has: (token: unknown) => services.has(token),
        resolve: (token: unknown) => services.get(token),
      },
    };
    const router = (
      options: {
        systemApiKeyRoutes?: boolean;
        keyAdministrationRoutes?: boolean;
      } = {},
    ) =>
      mountApiKeyRoutes({
        ...host,
        config: { get: () => options },
      } as unknown as AppPluginApplication);
    routeApp = {
      ...host,
      config: { get: () => undefined },
    } as unknown as AppPluginApplication;
    const routes = new Hono<{
      Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
    }>();
    routes.route('/api', await router());
    routes.route('/api/disabled', await router({ systemApiKeyRoutes: false }));
    routes.route(
      '/api/no-admin',
      await router({ keyAdministrationRoutes: false }),
    );
    routes.get(
      '/settings/:id/:action',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      async (context) => {
        const decision = await context.get('authz').authorize({
          resource: { type: 'settings', id: context.req.param('id') },
          action: context.req.param('action'),
        });
        return context.json(
          {
            effect: decision.effect,
            principal: context.get('authz').identity.principal.id,
          },
          decision.effect === 'permit' ? 200 : 403,
        );
      },
    );
    app = routes as unknown as Hono;
    adminCookie = await signIn('ada@example.com');
    memberCookie = await signIn('max@example.com');
  });

  afterAll(async () => {
    await testDatabase.destroy();
  });

  it('publishes one independently guarded endpoint for each ejectable operation', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
    for (const [operationId, file] of Object.entries(
      metadata.nocobase.ejectable.server,
    )) {
      const { default: contribution } = (await import('../' + file)) as {
        default: AppApiRouteContribution<AppPluginApplication>;
      };
      expect(apiKeysPlugin.routes).toContain(contribution);
      const router = await contribution.createRouter(routeApp);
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

  it('can omit member and rule administration independently of system and personal keys', async () => {
    for (const [method, path] of [
      ['GET', '/apiKeys/members'],
      ['DELETE', '/apiKeys/members/missing-key'],
      ['GET', '/apiKeys/rules'],
      ['PATCH', '/apiKeys/rules'],
    ]) {
      expect((await call('/no-admin' + path, adminCookie, method)).status).toBe(
        404,
      );
    }
    expect((await call('/no-admin/apiKeys', adminCookie)).status).toBe(200);
    expect((await call('/no-admin/systemApiKeys', adminCookie)).status).toBe(
      200,
    );
  });

  it('omits only system key management routes when disabled', async () => {
    const created = await systemKeys.create(adminId, {
      name: 'Existing integration',
      expiresInDays: 30,
      permissions: readOrders,
    });
    const id = created.key.identityId;
    try {
      for (const [method, suffix] of [
        ['GET', ''],
        ['POST', ''],
        ['GET', '/' + id],
        ['POST', '/' + id + '/rotate'],
        ['DELETE', '/' + id],
      ]) {
        expect(
          (await call('/disabled/systemApiKeys' + suffix, adminCookie, method))
            .status,
        ).toBe(404);
      }
      expect((await call('/disabled/apiKeys', adminCookie)).status).toBe(200);
      expect((await call('/disabled/apiKeys/rules', adminCookie)).status).toBe(
        200,
      );
      expect(
        (await asKey(created.secret, '/settings/orders/read')).status,
      ).toBe(200);
      for (const path of [
        'grantable',
        'scopeOptions',
        'scopeObjects/orders',
        'objects/orders',
        'scopeRecords',
      ]) {
        const response = await asKey(
          created.secret,
          '/api/apiKeys/' + path + '?system=true',
        );
        expect({ path, status: response.status }).toEqual({
          path,
          status: 403,
        });
      }
    } finally {
      await call('/systemApiKeys/' + id, adminCookie, 'DELETE');
    }
  });

  it('offers sensitive directory reads only when held and never in a template', async () => {
    const grantable = async (cookie: string) => {
      const response = await call('/apiKeys/grantable', cookie);
      expect(response.status).toBe(200);
      return (
        (await response.json()) as {
          data: Awaited<ReturnType<typeof keys.grantable>>;
        }
      ).data;
    };
    await authz.permissionSets.update('staff', {
      key: 'staff',
      grants: [authz.settings.grant('personalApiKeys', ['create'])],
    });
    try {
      const member = await grantable(memberCookie);
      expect(
        member.grants.some(({ resource }) => resource.type === 'user'),
      ).toBe(false);
      const read = { resource: directory, actions: [{ action: 'read' }] };
      const denied = await call('/apiKeys', memberCookie, 'POST', {
        name: 'directory',
        expiresInDays: 7,
        permissions: { grants: [read] },
      });
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({
        error: { reason: 'KEY_SCOPE_EXCEEDS_YOURS' },
      });

      await authz.permissionSets.update('staff', {
        key: 'staff',
        grants: [read],
      });
      for (const cookie of [adminCookie, memberCookie]) {
        const view = await grantable(cookie);
        expect(view.unrestricted).toBe(cookie === adminCookie);
        expect(
          view.grants.find(({ resource }) => resource.type === 'user')?.actions,
        ).toMatchObject([
          { action: 'read', humanOnly: null, risk: 'sensitive' },
          ...accountActions.map((action) => ({
            action,
            humanOnly: 'People only',
          })),
        ]);
        const template = view.templates.find(({ id }) => id === 'read-only');
        expect(
          template?.permissions.grants.some(
            ({ resource }) => resource.type === 'user',
          ),
        ).toBe(false);
      }
    } finally {
      await authz.permissionSets.update('staff', {
        key: 'staff',
        grants: [authz.settings.grant('orders', ['read'])],
      });
    }
  });

  it.each(accountActions)(
    'refuses user/%s on both personal and system keys',
    async (action) => {
      for (const path of ['/apiKeys', '/systemApiKeys']) {
        const response = await call(path, adminCookie, 'POST', {
          name: 'admin',
          expiresInDays: 7,
          permissions: {
            grants: [{ resource: directory, actions: [{ action }] }],
          },
        });
        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({
          error: { reason: 'KEY_ACTION_HUMAN_ONLY' },
        });
      }
    },
  );

  it('shows someone who holds everything the person-only actions of a type without items, and refuses them to a key', async () => {
    const admin = await keys.grantable(adminId);
    expect(admin.unrestricted).toBe(true);
    expect(
      admin.grants.find((grant) => grant.resource.type === 'account'),
    ).toEqual({
      resource: { type: 'account', id: '*' },
      title: null,
      actions: [
        {
          action: 'manage',
          title: null,
          humanOnly: 'People only',
          risk: null,
        },
      ],
    });
    const member = await keys.grantable(memberId);
    expect(
      member.grants.some((grant) => grant.resource.type === 'account'),
    ).toBe(false);
    await expect(
      systemKeys.create(adminId, {
        name: 'accounts',
        expiresInDays: 30,
        permissions: {
          grants: [
            {
              resource: { type: 'account', id: '*' },
              actions: [{ action: 'manage' }],
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ code: 'KEY_ACTION_HUMAN_ONLY' });
  });

  it('acts as an identity of its own, changes at once with a record of the change, rotates, stops and outlives its owner', async () => {
    const made = await call('/systemApiKeys', adminCookie, 'POST', {
      name: 'ERP sync',
      ownerId: memberId,
      expiresInDays: null,
      permissions: readOrders,
    });
    expect(made.status).toBe(201);
    const { data: created } = (await made.json()) as {
      data: {
        key: { identityId: string; owner: { id: string } };
        secret: string;
      };
    };
    const { identityId } = created.key;
    expect(created.key.owner.id).toBe(memberId);
    // It calls as its own service account, never as a member, and holds a hidden protected set.
    const asSystem = await asKey(created.secret, '/settings/orders/read');
    expect(asSystem.status).toBe(200);
    expect(((await asSystem.json()) as { principal: string }).principal).toBe(
      identityId,
    );
    expect(
      authz.permissionSets.protection(systemKeySet(identityId)),
    ).toMatchObject({
      owner: '@nocobase/app-plugin-api-keys',
      hidden: true,
    });
    expect((await users.list()).items.map((user) => user.id)).not.toContain(
      identityId,
    );
    expect(
      (await asKey(created.secret, '/settings/orders/update')).status,
    ).toBe(403);

    // Its permissions change at once, recorded with who and what before and after.
    const both = {
      grants: [
        {
          resource: orders,
          actions: [{ action: 'read' }, { action: 'update' }],
        },
      ],
    };
    expect(
      (
        await call(
          `/systemApiKeys/${identityId}/permissions`,
          adminCookie,
          'PUT',
          {
            permissions: both,
          },
        )
      ).status,
    ).toBe(200);
    expect(
      (await asKey(created.secret, '/settings/orders/update')).status,
    ).toBe(200);
    const events = (
      (await (
        await call(`/systemApiKeys/${identityId}/events`, adminCookie)
      ).json()) as {
        data: {
          action: string;
          actor: { id: string } | null;
          details: unknown;
        }[];
      }
    ).data;
    expect(events[0]).toMatchObject({
      action: 'permissions',
      actor: { id: adminId },
      details: { before: readOrders, after: both },
    });
    expect(events.at(-1)).toMatchObject({ action: 'create' });

    // Rotated, the old value stops at once and the identity and permissions stay.
    const rotated = (
      (await (
        await call(`/systemApiKeys/${identityId}/rotate`, adminCookie, 'POST')
      ).json()) as { data: { secret: string; key: { identityId: string } } }
    ).data;
    expect(rotated.key.identityId).toBe(identityId);
    expect((await asKey(created.secret, '/settings/orders/read')).status).toBe(
      401,
    );
    expect(
      (await asKey(rotated.secret, '/settings/orders/update')).status,
    ).toBe(200);

    // Its owner disabled, it goes on; disabled itself, it stops at once.
    await users.disable(memberId);
    try {
      expect(
        (await asKey(rotated.secret, '/settings/orders/read')).status,
      ).toBe(200);
    } finally {
      await users.enable(memberId);
    }
    expect(
      (await call(`/systemApiKeys/${identityId}/disable`, adminCookie, 'POST'))
        .status,
    ).toBe(200);
    expect((await asKey(rotated.secret, '/settings/orders/read')).status).toBe(
      401,
    );
    expect(
      (await call(`/systemApiKeys/${identityId}/enable`, adminCookie, 'POST'))
        .status,
    ).toBe(200);
    expect((await asKey(rotated.secret, '/settings/orders/read')).status).toBe(
      200,
    );

    // Deleted, its key, account and set go; the activity stays.
    expect(
      (await call(`/systemApiKeys/${identityId}`, adminCookie, 'DELETE'))
        .status,
    ).toBe(204);
    expect((await asKey(rotated.secret, '/settings/orders/read')).status).toBe(
      401,
    );
    expect(
      await authz.permissionSets.get(systemKeySet(identityId)),
    ).toBeUndefined();
    expect(
      (await systemKeys.events(identityId).catch(() => 'gone')) as unknown,
    ).toBe('gone');
  });

  it('opens to apiKeys read, and changes only with manage', async () => {
    // Disabling the member above ended their session.
    memberCookie = await signIn('max@example.com');
    expect((await call('/systemApiKeys', memberCookie)).status).toBe(403);
    expect((await call('/apiKeys/members', memberCookie)).status).toBe(403);
    await authz.permissionSets.update('staff', {
      key: 'staff',
      grants: [
        authz.settings.grant('orders', ['read']),
        authz.settings.grant('apiKeys', ['read']),
      ],
    });
    try {
      expect((await call('/systemApiKeys', memberCookie)).status).toBe(200);
      expect(
        (
          await call('/systemApiKeys', memberCookie, 'POST', {
            name: 'x',
            expiresInDays: 7,
            permissions: readOrders,
          })
        ).status,
      ).toBe(403);
    } finally {
      await authz.permissionSets.update('staff', {
        key: 'staff',
        grants: [authz.settings.grant('orders', ['read'])],
      });
    }
  });

  it('protects a key’s hidden set in another process sharing the database, created after that process started', async () => {
    // Another instance of the application, booted before the key exists.
    const other = createAppAuthorization({ connection: database.connection() });
    const otherKeys = new SystemApiKeys({
      connection: () => database.connection(),
      keys,
      users: () => users,
      authorization: () => other,
    });
    otherKeys.protectAll();
    const created = await systemKeys.create(adminId, {
      name: 'elsewhere',
      expiresInDays: 30,
      permissions: readOrders,
    });
    const set = systemKeySet(created.key.identityId);
    expect(other.permissionSets.protection(set)).toMatchObject({
      owner: '@nocobase/app-plugin-api-keys',
      hidden: true,
      allow: [],
    });
    expect(() => other.permissionSets.assertWritable(set, 'update')).toThrow();
    expect(() => other.permissionSets.assertWritable(set, 'assign')).toThrow();
    otherKeys.release();
  });

  it('boots beside a root role and an application’s role named in the reserved prefix, leaving both as they were', async () => {
    // An application's own role named so before the prefix was reserved, held by a member, which the upgrade listed.
    await authz.permissionSets.create({
      key: 'system-key-sales',
      grants: [authz.settings.grant('orders', ['read'])],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: memberId },
      permissionSet: 'system-key-sales',
    });
    await exempt('system-key-sales');
    try {
      // Another instance whose root set is configured under the prefix too.
      const other = createAppAuthorization({
        connection: database.connection(),
        config: { permissionSets: { rootSet: 'system-key-operators' } },
      });
      const otherKeys = new SystemApiKeys({
        connection: () => database.connection(),
        keys,
        users: () => users,
        authorization: () => other,
      });
      const exemptions = await otherKeys.exemptions();
      expect(exemptions).toEqual(['system-key-sales']);
      expect(() => otherKeys.protectAll(exemptions)).not.toThrow();
      // The root set stays the application's, unrestricted as configured.
      expect(
        other.permissionSets.protection('system-key-operators'),
      ).toMatchObject({ unrestricted: true });
      expect(
        other.permissionSets.protection('system-key-operators')?.owner,
      ).not.toBe('@nocobase/app-plugin-api-keys');
      // The application's role is neither hidden nor locked, and still grants its member.
      expect(
        other.permissionSets.protection('system-key-sales'),
      ).toBeUndefined();
      expect(() =>
        other.permissionSets.assertWritable('system-key-sales', 'update'),
      ).not.toThrow();
      expect(
        (
          await other.permissionSets.getEffective({
            principal: { type: 'user', id: memberId },
          })
        ).map((set) => set.key),
      ).toContain('system-key-sales');
      // A system key made after that instance started is still protected there.
      const created = await systemKeys.create(adminId, {
        name: 'beside a root role',
        expiresInDays: 30,
        permissions: readOrders,
      });
      expect(
        other.permissionSets.protection(systemKeySet(created.key.identityId))
          ?.hidden,
      ).toBe(true);
      otherKeys.release();
    } finally {
      for (const assignment of await authz.permissionSets.listAssignments(
        'system-key-sales',
      ))
        await authz.permissionSets.revoke(assignment.id);
      await authz.permissionSets.delete('system-key-sales');
    }
  });

  it('protects a set in the prefix that is being created when another process starts, once it becomes a system key', async () => {
    // A creation in flight: the set exists, the key is not listed yet.
    const robot = await users.createServiceAccount({ name: 'In flight' });
    const set = systemKeySet(robot.id);
    await authz.permissionSets.create({ key: set, grants: [] });
    try {
      // An instance starting now leaves out only what the upgrade listed, never what it finds in the prefix.
      const other = createAppAuthorization({
        connection: database.connection(),
      });
      const otherKeys = new SystemApiKeys({
        connection: () => database.connection(),
        keys,
        users: () => users,
        authorization: () => other,
      });
      otherKeys.protectAll(await otherKeys.exemptions());
      expect(other.permissionSets.protection(set)).toMatchObject({
        owner: '@nocobase/app-plugin-api-keys',
        hidden: true,
      });
      expect(() =>
        other.permissionSets.assertWritable(set, 'assign'),
      ).toThrow();
      otherKeys.release();
    } finally {
      await authz.permissionSets.delete(set);
    }
  });

  it('takes an owner who is an active member, never a service account', async () => {
    const robot = await users.createServiceAccount({ name: 'Robot owner' });
    await expect(
      systemKeys.create(adminId, {
        name: 'owned',
        ownerId: robot.id,
        expiresInDays: 30,
        permissions: readOrders,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_OWNER' });
    const created = await systemKeys.create(adminId, {
      name: 'owned',
      ownerId: memberId,
      expiresInDays: 30,
      permissions: readOrders,
    });
    expect(created.key.owner?.id).toBe(memberId);
    expect(
      (
        await call(
          `/systemApiKeys/${created.key.identityId}`,
          adminCookie,
          'PATCH',
          { ownerId: robot.id },
        )
      ).status,
    ).toBe(400);
  });

  it('changes permissions one at a time, recording each change against the one before', async () => {
    const created = await systemKeys.create(adminId, {
      name: 'busy',
      expiresInDays: 30,
      permissions: { grants: [] },
    });
    const update = {
      grants: [{ resource: orders, actions: [{ action: 'update' }] }],
    };
    await Promise.all([
      systemKeys.setPermissions(created.key.identityId, adminId, readOrders),
      systemKeys.setPermissions(created.key.identityId, adminId, update),
    ]);
    const changes = (await systemKeys.events(created.key.identityId))
      .filter((event) => event.action === 'permissions')
      .reverse()
      .map((event) => event.details as { before: unknown; after: unknown });
    expect(changes).toHaveLength(2);
    // The second change replaced what the first wrote, whichever ran first.
    expect(changes[0]!.before).toEqual({ grants: [] });
    expect(changes[1]!.before).toEqual(changes[0]!.after);
    expect((await systemKeys.get(created.key.identityId)).permissions).toEqual(
      changes[1]!.after,
    );
  });

  it('adopts a service account’s chosen key, keeping its own scope, once', async () => {
    const robot = await users.createServiceAccount({ name: 'Studio key' });
    // An application's organization key: its own scope narrower than what the account holds.
    const own = await keys.create(
      robot.id,
      { name: 'org', expiresInDays: null, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    const other = await keys.create(
      robot.id,
      { name: 'other', expiresInDays: null, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    const stored = async (id: string) =>
      (
        await database
          .connection()
          .query.selectFrom('apikey')
          .select(['permissions'])
          .where('id', '=', id)
          .executeTakeFirst<{ permissions: unknown }>()
      )?.permissions;
    const before = await stored(own.key.id);
    const holds = {
      grants: [
        {
          resource: orders,
          actions: [{ action: 'read' }, { action: 'update' }],
        },
      ],
    };
    // What the application's own set gives the account, as Studio's organization keys hold.
    await authz.permissionSets.create({
      key: `api-key-${robot.id}`,
      grants: holds.grants,
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: robot.id },
      permissionSet: `api-key-${robot.id}`,
    });
    await expect(
      systemKeys.adopt({ identityId: robot.id, keyId: 'not-its-key' }),
    ).rejects.toMatchObject({ code: 'NO_KEY' });
    // Grants the account does not hold are never given.
    await expect(
      systemKeys.adopt({
        identityId: robot.id,
        keyId: own.key.id,
        permissions: {
          grants: [
            ...holds.grants,
            {
              resource: { type: 'resource', id: 'apiKeys' },
              actions: [{ action: 'read' }],
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ code: 'ADOPT_NOT_HELD' });
    expect(await systemKeys.isSystemKey(robot.id)).toBe(false);
    const history = [
      {
        action: 'create' as const,
        actorId: adminId,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const adopted = await systemKeys.adopt({
      identityId: robot.id,
      keyId: own.key.id,
      events: history,
    });
    expect(adopted.id).toBe(own.key.id);
    // The set takes what the account holds, read from it; the key keeps its narrower scope, so it still only reads.
    expect(
      (await authz.permissionSets.get(systemKeySet(robot.id)))?.grants,
    ).toEqual(holds.grants);
    expect(await stored(own.key.id)).toEqual(before);
    expect((await asKey(own.secret, '/settings/orders/read')).status).toBe(200);
    expect((await asKey(own.secret, '/settings/orders/update')).status).toBe(
      403,
    );
    expect(await stored(other.key.id)).toEqual(before);
    // The same import again adds nothing; another key of the account is refused.
    await systemKeys.adopt({
      identityId: robot.id,
      keyId: own.key.id,
      events: history,
    });
    await expect(
      systemKeys.adopt({ identityId: robot.id, keyId: other.key.id }),
    ).rejects.toMatchObject({ code: 'ALREADY_SYSTEM_KEY' });
    const events = await systemKeys.events(robot.id);
    expect(events.map((event) => event.action).sort()).toEqual([
      'adopt',
      'create',
    ]);
    // The first change records what the key held before: its own scope, which is in the current format.
    await systemKeys.setPermissions(robot.id, adminId, { grants: [] });
    const change = (await systemKeys.events(robot.id)).find(
      (event) => event.action === 'permissions',
    );
    expect(change?.details).toEqual({
      before: readOrders,
      after: { grants: [] },
    });
  });

  it('never gives a system key a name an application’s role holds, held or listed by the upgrade, or another owner’s', async () => {
    const robot = await users.createServiceAccount({ name: 'Taken' });
    const own = await keys.create(
      robot.id,
      { name: 'org', expiresInDays: null, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    await authz.permissionSets.create({
      key: `api-key-${robot.id}`,
      grants: readOrders.grants,
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: robot.id },
      permissionSet: `api-key-${robot.id}`,
    });
    // An application's role that carries the reserved name, held by a member and listed by the upgrade.
    const taken = systemKeySet(robot.id);
    await authz.permissionSets.create({ key: taken, grants: [] });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: memberId },
      permissionSet: taken,
    });
    await exempt(taken);
    await expect(
      systemKeys.adopt({ identityId: robot.id, keyId: own.key.id }),
    ).rejects.toMatchObject({ code: 'SYSTEM_KEY_SET_TAKEN' });
    // Nothing changed: the role keeps no grants and its member.
    expect((await authz.permissionSets.get(taken))?.grants).toEqual([]);
    expect(
      (await authz.permissionSets.listAssignments(taken)).map(
        (assignment) => assignment.subject.id,
      ),
    ).toEqual([memberId]);
    // Gone, its name stays the application's: every process started since leaves it unprotected.
    for (const assignment of await authz.permissionSets.listAssignments(taken))
      await authz.permissionSets.revoke(assignment.id);
    await authz.permissionSets.delete(taken);
    await expect(
      systemKeys.adopt({ identityId: robot.id, keyId: own.key.id }),
    ).rejects.toMatchObject({ code: 'SYSTEM_KEY_SET_TAKEN' });
    expect(await systemKeys.isSystemKey(robot.id)).toBe(false);
    expect(await authz.permissionSets.get(taken)).toBeFalsy();

    // A name another owner protects, such as a root set configured under the prefix, is theirs.
    const rooted = await users.createServiceAccount({ name: 'Rooted' });
    const rootedKey = await keys.create(
      rooted.id,
      { name: 'org', expiresInDays: null, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    const release = authz.permissionSets.protect({
      owner: 'an application',
      keys: [systemKeySet(rooted.id)],
      allow: [],
    });
    try {
      await expect(
        systemKeys.adopt({ identityId: rooted.id, keyId: rootedKey.key.id }),
      ).rejects.toMatchObject({ code: 'SYSTEM_KEY_SET_TAKEN' });
      expect(await systemKeys.isSystemKey(rooted.id)).toBe(false);
    } finally {
      release();
    }
  });

  it('answers a repeated import only when it asks for the same grants, in any order', async () => {
    const robot = await users.createServiceAccount({ name: 'Replayed' });
    const own = await keys.create(
      robot.id,
      { name: 'org', expiresInDays: null, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    const both = {
      grants: [
        {
          resource: orders,
          actions: [{ action: 'read' }, { action: 'update' }],
        },
      ],
    };
    await authz.permissionSets.create({
      key: `api-key-${robot.id}`,
      grants: both.grants,
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: robot.id },
      permissionSet: `api-key-${robot.id}`,
    });
    await systemKeys.adopt({
      identityId: robot.id,
      keyId: own.key.id,
      permissions: both,
      // History brought along may hold an import of its own; it never stands for this one.
      events: [
        {
          action: 'adopt',
          actorId: null,
          details: { request: 'held' },
          createdAt: new Date(Date.now() - 86_400_000).toISOString(),
        },
      ],
    });
    // The same grants split into one per action and listed the other way round are the same import.
    await expect(
      systemKeys.adopt({
        identityId: robot.id,
        keyId: own.key.id,
        permissions: {
          grants: [
            { resource: orders, actions: [{ action: 'update' }] },
            { resource: orders, actions: [{ action: 'read' }] },
          ],
        },
      }),
    ).resolves.toMatchObject({ identityId: robot.id });
    // The same grants written in another order are the same import.
    await expect(
      systemKeys.adopt({
        identityId: robot.id,
        keyId: own.key.id,
        permissions: {
          grants: [
            {
              resource: orders,
              actions: [{ action: 'update' }, { action: 'read' }],
            },
          ],
        },
      }),
    ).resolves.toMatchObject({ identityId: robot.id });
    // Other grants, or none given, are another request.
    for (const permissions of [readOrders, undefined])
      await expect(
        systemKeys.adopt({
          identityId: robot.id,
          keyId: own.key.id,
          ...(permissions ? { permissions } : {}),
        }),
      ).rejects.toMatchObject({ code: 'ALREADY_SYSTEM_KEY' });
  });

  it('finishes deleting a key whose account could not be removed, when deleted again', async () => {
    const created = await systemKeys.create(adminId, {
      name: 'half deleted',
      expiresInDays: 30,
      permissions: readOrders,
    });
    const identityId = created.key.identityId;
    const remove = vi
      .spyOn(users, 'remove')
      .mockRejectedValueOnce(new Error('authentication store down'));
    try {
      await expect(systemKeys.remove(identityId, adminId)).rejects.toThrow(
        'authentication store down',
      );
      // The key is gone, its account not yet.
      expect(await systemKeys.isSystemKey(identityId)).toBe(false);
      expect(await users.get(identityId)).toBeTruthy();
      await systemKeys.remove(identityId, adminId);
      expect(await users.get(identityId)).toBeFalsy();
      // Once done, there is nothing to delete.
      await expect(
        systemKeys.remove(identityId, adminId),
      ).rejects.toMatchObject({ code: 'SYSTEM_KEY_NOT_FOUND' });
    } finally {
      remove.mockRestore();
    }
  });

  it('finishes deleting a key whose account was marked deleted before its cleanup failed, and tells its manager once', async () => {
    const revoked = vi.fn();
    const release = systemKeys.managers.add('half-deleted-ci', {
      onRevoked: revoked,
    });
    const managed = await systemKeys.createManaged(
      memberId,
      { name: 'CI half deleted', expiresInDays: 30, permissions: readOrders },
      { kind: 'half-deleted-ci', id: 'repo-2', title: 'acme/api' },
    );
    const identityId = managed.key.identityId;
    // The authentication plugin marks the account deleted, then fails removing its sessions.
    const remove = vi
      .spyOn(users, 'remove')
      .mockImplementationOnce(async (userId) => {
        await database
          .connection()
          .query.updateTable('user')
          .set({ deletedAt: new Date(), disabledAt: new Date() })
          .where('id', '=', userId)
          .execute();
        throw new Error('session store down');
      });
    try {
      await expect(systemKeys.remove(identityId, adminId)).rejects.toThrow(
        'session store down',
      );
      expect(await users.get(identityId)).toBeFalsy();
      expect(revoked).not.toHaveBeenCalled();
      await systemKeys.remove(identityId, adminId);
      expect(remove).toHaveBeenCalledTimes(2);
      const accounts = await database
        .connection()
        .query.selectFrom('account')
        .select(['id'])
        .where('userId', '=', identityId)
        .execute();
      expect(accounts).toEqual([]);
      expect(revoked).toHaveBeenCalledTimes(1);
      expect(revoked).toHaveBeenLastCalledWith(
        expect.objectContaining({
          identityId,
          how: 'deleted',
          noticeId: expect.any(String),
        }),
      );
      await expect(
        systemKeys.remove(identityId, adminId),
      ).rejects.toMatchObject({ code: 'SYSTEM_KEY_NOT_FOUND' });
      expect(revoked).toHaveBeenCalledTimes(1);
    } finally {
      remove.mockRestore();
      release();
    }
  });

  it('lets a feature manage keys for a person, never past what they hold, and tells it of a revocation', async () => {
    const revoked = vi.fn();
    const release = systemKeys.managers.add('repository-ci', {
      onRevoked: revoked,
    });
    try {
      const managedBy = {
        kind: 'repository-ci',
        id: 'repo-1',
        title: 'acme/web',
      };
      await expect(
        systemKeys.createManaged(
          memberId,
          {
            name: 'CI',
            expiresInDays: 30,
            permissions: {
              grants: [{ resource: orders, actions: [{ action: 'update' }] }],
            },
          },
          managedBy,
        ),
      ).rejects.toMatchObject({ code: 'KEY_SCOPE_EXCEEDS_YOURS' });
      const managed = await systemKeys.createManaged(
        memberId,
        { name: 'CI', expiresInDays: 30, permissions: readOrders },
        managedBy,
      );
      expect(managed.key.managedBy).toEqual(managedBy);
      // An administrator does not change a managed key's permissions or rotate it here.
      expect(
        (
          await call(
            `/systemApiKeys/${managed.key.identityId}/permissions`,
            adminCookie,
            'PUT',
            { permissions: readOrders },
          )
        ).status,
      ).toBe(400);
      // Nor edits or re-enables it.
      expect(
        (
          await call(
            `/systemApiKeys/${managed.key.identityId}`,
            adminCookie,
            'PATCH',
            { name: 'renamed' },
          )
        ).status,
      ).toBe(400);
      // A manager that fails is told again later.
      revoked.mockRejectedValueOnce(new Error('manager down'));
      await call(
        `/systemApiKeys/${managed.key.identityId}/disable`,
        adminCookie,
        'POST',
      );
      expect(revoked).toHaveBeenCalledTimes(1);
      expect(
        (
          await call(
            `/systemApiKeys/${managed.key.identityId}/enable`,
            adminCookie,
            'POST',
          )
        ).status,
      ).toBe(400);
      expect(await systemKeys.deliverNotices()).toBe(1);
      expect(await systemKeys.deliverNotices()).toBe(0);
      expect(revoked).toHaveBeenCalledTimes(2);
      expect(revoked).toHaveBeenLastCalledWith({
        noticeId: expect.any(String),
        identityId: managed.key.identityId,
        managedBy,
        actorId: adminId,
        how: 'disabled',
      });
      // The retry carries the same notice as the failed attempt, so the manager can tell a repeat.
      expect(revoked.mock.calls[0]![0].noticeId).toBe(
        revoked.mock.calls[1]![0].noticeId,
      );
      await call(
        `/systemApiKeys/${managed.key.identityId}`,
        adminCookie,
        'DELETE',
      );
      expect(revoked).toHaveBeenLastCalledWith(
        expect.objectContaining({ how: 'deleted' }),
      );
    } finally {
      release();
    }
  });

  it('shows administrators members’ keys to revoke, never their secret, and never system keys', async () => {
    const own = await keys.create(
      memberId,
      { name: 'laptop', expiresInDays: 7, permissions: readOrders },
      await keys.identityOf(memberId),
    );
    keysConfig = {
      allowSameAsMe: true,
      personalMaxDays: null,
      personalDefaultDays: 90,
      idleDisableDays: null,
    };
    const full = await keys.create(
      memberId,
      { name: 'script', expiresInDays: 7, permissions: null },
      await keys.identityOf(memberId),
    );
    await systemKeys.create(adminId, {
      name: 'system',
      expiresInDays: 7,
      permissions: readOrders,
    });
    const listed = (await (
      await call('/apiKeys/members', adminCookie)
    ).json()) as {
      data: { id: string; name: string; member: { id: string } }[];
    };
    expect(listed.data.map((key) => key.name).sort()).toEqual([
      'laptop',
      'script',
    ]);
    expect(JSON.stringify(listed)).not.toContain(own.secret);
    const sameAsMember = (await (
      await call('/apiKeys/members?sameAsMember=true', adminCookie)
    ).json()) as { data: { id: string }[] };
    expect(sameAsMember.data.map((key) => key.id)).toEqual([full.key.id]);
    // One key by its id, as a picker names the key it was opened with.
    const byId = (await (
      await call(`/apiKeys/members?keyId=${own.key.id}`, adminCookie)
    ).json()) as { data: { id: string }[] };
    expect(byId.data.map((key) => key.id)).toEqual([own.key.id]);
    const system = (await systemKeys.list({ search: 'system' })).data[0]!;
    expect(
      (await systemKeys.list({ keyId: system.id })).data.map((key) => key.id),
    ).toEqual([system.id]);
    expect(
      (await call(`/apiKeys/members/${full.key.id}`, adminCookie, 'DELETE'))
        .status,
    ).toBe(204);
    expect((await asKey(full.secret, '/settings/orders/read')).status).toBe(
      401,
    );
  });

  it('opens the permission selectors to a signed-in member, never to a key not given them', async () => {
    keysConfig = { allowSameAsMe: true };
    const issue = async (permissions: typeof readOrders | null) =>
      (
        await keys.create(
          memberId,
          { name: 'selector', expiresInDays: 7, permissions },
          await keys.identityOf(memberId),
        )
      ).secret;
    const secrets = [await issue(readOrders), await issue(null)];
    const router = new Hono();
    for (const route of authorizationPlugin.routes)
      router.route('/api', await route.createRouter(routeApp));
    router.route('/api', await mountApiKeyRoutes(routeApp));
    for (const [path, expected] of [
      [
        '/api/authorization/permissionSets/grantableOptions',
        ['API_KEY_SESSION_FORBIDDEN', 'API_KEY_SESSION_FORBIDDEN'],
      ],
      [
        '/api/apiKeys/grantable',
        ['AUTHORIZATION_DENIED', 'AUTHORIZATION_DENIED'],
      ],
    ] as const) {
      const signedIn = await router.request(path, {
        headers: { cookie: memberCookie },
      });
      expect(signedIn.status).toBe(200);
      const reasons = [];
      for (const secret of secrets) {
        const refused = await router.request(path, {
          headers: { 'x-api-key': secret },
        });
        expect(refused.status).toBe(403);
        const body = (await refused.json()) as { error: { reason: string } };
        reasons.push(body.error.reason);
      }
      expect(reasons).toEqual(expected);
    }
  });

  describe('managed by a key', () => {
    const grant = (id: string, ...actions: string[]) => ({
      resource: { type: 'resource', id },
      actions: actions.map((action) => ({ action })),
    });
    const withKey = (
      secret: string,
      path: string,
      method = 'GET',
      body?: unknown,
    ) =>
      app.request('/api' + path, {
        method,
        headers: { 'x-api-key': secret, 'content-type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const reasonOf = async (response: Response) => ({
      status: response.status,
      reason: ((await response.json()) as { error?: { reason?: string } }).error
        ?.reason,
    });
    const personalKey = async (permissions: unknown) =>
      keys.create(
        adminId,
        { name: 'automation', expiresInDays: 7, permissions },
        await keys.identityOf(adminId),
      );
    const systemKey = (permissions: unknown) =>
      systemKeys.create(adminId, {
        name: 'operator',
        expiresInDays: 7,
        permissions,
      });

    it('manages system keys when given apiKeys/manage, never past its own permissions', async () => {
      keysConfig = { allowSameAsMe: true };
      const operator = await systemKey({
        grants: [
          grant('apiKeys', 'read', 'manage'),
          { resource: orders, actions: [{ action: 'read' }] },
        ],
      });
      const wider = await systemKey({
        grants: [{ resource: orders, actions: [{ action: 'update' }] }],
      });
      const input = { name: 'minted', expiresInDays: 7 };
      const created = await withKey(operator.secret, '/systemApiKeys', 'POST', {
        ...input,
        permissions: readOrders,
      });
      expect(created.status).toBe(201);
      const minted = (
        (await created.json()) as { data: { key: { identityId: string } } }
      ).data.key.identityId;
      const update = {
        grants: [{ resource: orders, actions: [{ action: 'update' }] }],
      };
      for (const [path, method, body] of [
        ['/systemApiKeys', 'POST', { ...input, permissions: update }],
        [
          `/systemApiKeys/${minted}/permissions`,
          'PUT',
          { permissions: update },
        ],
        [`/systemApiKeys/${wider.key.identityId}/rotate`, 'POST', undefined],
      ] as const)
        expect(
          await reasonOf(await withKey(operator.secret, path, method, body)),
        ).toEqual({ status: 403, reason: 'KEY_SCOPE_EXCEEDS_YOURS' });
      expect(
        (
          await withKey(
            operator.secret,
            `/systemApiKeys/${minted}/rotate`,
            'POST',
          )
        ).status,
      ).toBe(200);
      expect(
        (await withKey(operator.secret, `/systemApiKeys/${minted}`, 'DELETE'))
          .status,
      ).toBe(204);
      // Following its person, a key manages system keys as they do.
      const following = await personalKey(null);
      expect((await withKey(following.secret, '/systemApiKeys')).status).toBe(
        200,
      );
      expect(
        (
          await withKey(following.secret, '/systemApiKeys', 'POST', {
            ...input,
            permissions: update,
          })
        ).status,
      ).toBe(201);
      expect(
        (
          await withKey(
            following.secret,
            `/systemApiKeys/${wider.key.identityId}/rotate`,
            'POST',
          )
        ).status,
      ).toBe(200);
    }, 20_000);

    it('makes personal keys when given personalApiKeys/create, one following the person only from another such key, and none for a service account', async () => {
      keysConfig = { allowSameAsMe: true };
      const permissions = {
        grants: [
          grant('personalApiKeys', 'create'),
          { resource: orders, actions: [{ action: 'read' }] },
        ],
      };
      const maker = await personalKey(permissions);
      const following = await personalKey(null);
      const input = { name: 'child', expiresInDays: 7 };
      expect(
        (
          await withKey(maker.secret, '/apiKeys', 'POST', {
            ...input,
            permissions: readOrders,
          })
        ).status,
      ).toBe(201);
      expect((await withKey(maker.secret, '/apiKeys')).status).toBe(200);
      for (const [path, body] of [
        ['/apiKeys', { ...input, permissions: null }],
        [
          '/apiKeys',
          {
            ...input,
            permissions: { grants: [grant('apiKeys', 'manage')] },
          },
        ],
        [`/apiKeys/${following.key.id}/rotate`, undefined],
      ] as const)
        expect(
          await reasonOf(await withKey(maker.secret, path, 'POST', body)),
        ).toEqual({ status: 403, reason: 'KEY_SCOPE_EXCEEDS_YOURS' });
      expect(
        (await withKey(maker.secret, `/apiKeys/${maker.key.id}/rotate`, 'POST'))
          .status,
      ).toBe(200);
      for (const given of [readOrders, null])
        expect(
          (
            await withKey(following.secret, '/apiKeys', 'POST', {
              ...input,
              permissions: given,
            })
          ).status,
        ).toBe(201);
      const service = await systemKey(permissions);
      expect(
        await reasonOf(
          await withKey(service.secret, '/apiKeys', 'POST', {
            ...input,
            permissions: readOrders,
          }),
        ),
      ).toEqual({ status: 400, reason: 'PERSON_REQUIRED' });
    });

    it('answers an agent about its person’s keys only when it was given personalApiKeys/create', async () => {
      const mine = await personalKey(readOrders);
      authz.credentials.objectSources.add('orders', {
        list: () => Promise.resolve([]),
      });
      const release = auth.addCredentialResolver((headers) => {
        const given = headers.get('x-test-agent-actions');
        return Promise.resolve(
          given === null
            ? undefined
            : {
                type: 'run',
                id: 'run-1',
                userId: adminId,
                scheme: 'runToken',
                actions: () => Promise.resolve(new Set(given.split(','))),
              },
        );
      });
      const asAgent = (path: string, given: string) =>
        app.request('/api/apiKeys' + path, {
          headers: { 'x-test-agent-actions': given },
        });
      try {
        for (const path of [
          `/${mine.key.id}`,
          `/${mine.key.id}/catalog`,
          '/grantable',
          '/objects/orders',
          '/scopeRecords?resource=orders&action=read&scope=order',
        ]) {
          const allowed = await asAgent(
            path,
            'personalApiKeys/create,orders/read',
          );
          expect({ path, status: allowed.status }).toEqual({
            path,
            status: 200,
          });
          // The person may; the agent was not given it.
          expect(await reasonOf(await asAgent(path, 'orders/read'))).toEqual({
            status: 403,
            reason: 'API_KEY_SESSION_FORBIDDEN',
          });
        }
      } finally {
        release();
      }
    });

    it('bounds a credential another plugin issued by the actions it was given', async () => {
      const own = await keys.identityOf(adminId);
      await expect(
        keys.issuedIdentity(own, { id: 'run' }),
      ).rejects.toMatchObject({ code: 'KEY_SCOPE_EXCEEDS_YOURS' });
      const bounded = await keys.issuedIdentity(own, {
        id: 'run',
        // An entry that names no resource, or no action of one, gives nothing and breaks nothing.
        actions: () =>
          Promise.resolve(new Set(['apiKeys/read', 'malformed', '/read', ''])),
      });
      expect(bounded.keyScope?.permissions).toEqual([
        { resource: { type: 'resource', id: 'apiKeys' }, actions: ['read'] },
      ]);
      await expect(
        keys.checkPermissions({ grants: [grant('apiKeys', 'read')] }, bounded),
      ).resolves.toBeDefined();
      await expect(
        keys.checkPermissions(readOrders, bounded),
      ).rejects.toMatchObject({ code: 'KEY_SCOPE_EXCEEDS_YOURS' });
    });
  });

  it('applies the rules to keys made or rotated afterwards', async () => {
    const save = (input: ApiKeysConfig) => {
      keysConfig = {
        allowSameAsMe: false,
        personalMaxDays: null,
        personalDefaultDays: 30,
        idleDisableDays: null,
        ...input,
      };
    };
    const before = await keys.create(
      memberId,
      { name: 'long', expiresInDays: 365, permissions: readOrders },
      await keys.identityOf(memberId),
    );
    save({ personalMaxDays: 30 });
    const rejected = await call('/no-admin/apiKeys', adminCookie, 'POST', {
      name: 'too long',
      expiresInDays: 60,
      permissions: readOrders,
    });
    expect(rejected.status).toBe(400);
    expect(await rejected.json()).toMatchObject({
      error: { reason: 'INVALID_EXPIRY' },
    });
    // A key that exists keeps its expiry.
    expect((await keys.get(memberId, before.key.id)).expiresAt).toBe(
      before.key.expiresAt,
    );
    await expect(
      keys.create(
        memberId,
        { name: 'too long', expiresInDays: 60, permissions: readOrders },
        await keys.identityOf(memberId),
      ),
    ).rejects.toMatchObject({ code: 'INVALID_EXPIRY' });
    await expect(
      keys.create(
        memberId,
        { name: 'full', expiresInDays: 7, permissions: null },
        await keys.identityOf(memberId),
      ),
    ).rejects.toMatchObject({ code: 'SAME_AS_ME_DISABLED' });
    // Rotated now, it renews for no longer than the rule allows.
    const rotated = await keys.rotate(memberId, before.key.id);
    const lifetime =
      new Date(rotated.key.expiresAt!).getTime() -
      new Date(rotated.key.createdAt).getTime();
    expect(Math.round(lifetime / DAY)).toBe(30);
  });

  it('disables idle keys by the rule each key took when issued or rotated, a week after reminding, and reminds of a system key expiring', async () => {
    const reminders: IdleReminder[] = [];
    const idle = new IdleKeys({
      connection: () => database.connection(),
      config: () => ({}),
      systemKeys,
      remind: (reminder) => {
        reminders.push(reminder);
        return Promise.resolve();
      },
    });
    const rules = (idleDisableDays: number | null) => {
      keysConfig = {
        allowSameAsMe: false,
        personalMaxDays: 30,
        personalDefaultDays: 30,
        idleDisableDays,
      };
    };
    rules(null);
    // Made while the rule is off: the rule turned on later does not reach it.
    const older = await keys.create(
      memberId,
      { name: 'older', expiresInDays: 30, permissions: readOrders },
      await keys.identityOf(memberId),
    );
    rules(30);
    const fresh = await keys.create(
      memberId,
      { name: 'fresh', expiresInDays: 30, permissions: readOrders },
      await keys.identityOf(memberId),
    );
    const start = Date.now();
    const at = (day: number) => new Date(start + day * DAY);
    const enabled = async (id: string) =>
      (await keys.get(memberId, id)).enabled;
    const about = (id: string) =>
      reminders.filter((entry) => entry.keyId === id && entry.kind === 'idle');
    await idle.sweep(at(22));
    expect(about(fresh.key.id)).toEqual([]);
    await idle.sweep(at(23));
    expect(about(fresh.key.id)).toHaveLength(1);
    expect(about(fresh.key.id)[0]).toMatchObject({ userId: memberId });
    // A sweep that did not run for a while does not disable it the day it resumes: a week after the reminder.
    await idle.sweep(at(29));
    expect(await enabled(fresh.key.id)).toBe(true);
    // A change of the rule does not reach a key already made.
    rules(60);
    await idle.sweep(at(31));
    expect(await enabled(fresh.key.id)).toBe(false);
    expect(await enabled(older.key.id)).toBe(true);
    expect(about(older.key.id)).toEqual([]);
    // Rotated, the older key takes the rule in force now (60 days) and is reminded by it, not before.
    await keys.rotate(memberId, older.key.id);
    const rotatedAt = Date.now();
    await idle.sweep(new Date(rotatedAt + 52 * DAY));
    expect(about(older.key.id)).toEqual([]);
    await idle.sweep(new Date(rotatedAt + 53 * DAY));
    expect(about(older.key.id)).toHaveLength(1);
    // A system key's owner is told once that it expires within a week.
    rules(null);
    const expiring = await systemKeys.create(adminId, {
      name: 'expiring',
      ownerId: adminId,
      expiresInDays: 10,
      permissions: readOrders,
    });
    const expiryOf = () =>
      reminders.filter(
        (entry) => entry.kind === 'expiry' && entry.keyId === expiring.key.id,
      );
    await idle.sweep(at(2));
    expect(expiryOf()).toEqual([]);
    await idle.sweep(at(4));
    await idle.sweep(at(5));
    expect(expiryOf()).toEqual([
      expect.objectContaining({ userId: adminId, system: true }),
    ]);
  });
  it('keeps a key’s idle rule and reminders when it is edited', async () => {
    keysConfig = {
      allowSameAsMe: false,
      personalMaxDays: 30,
      personalDefaultDays: 30,
      idleDisableDays: 30,
    };
    const reminders: IdleReminder[] = [];
    const idle = new IdleKeys({
      connection: () => database.connection(),
      config: () => ({}),
      systemKeys,
      remind: (reminder) => {
        reminders.push(reminder);
        return Promise.resolve();
      },
    });
    const personal = await keys.create(
      memberId,
      { name: 'personal', expiresInDays: 30, permissions: readOrders },
      await keys.identityOf(memberId),
    );
    const system = await systemKeys.create(adminId, {
      name: 'system',
      description: 'before',
      ownerId: adminId,
      expiresInDays: 28,
      permissions: readOrders,
    });
    const start = Date.now();
    const at = (day: number) => new Date(start + day * DAY);
    const about = () =>
      reminders
        .filter((entry) =>
          [personal.key.id, system.key.id].includes(entry.keyId),
        )
        .map((entry) => `${entry.system ? 'system' : 'personal'} ${entry.kind}`)
        .sort();
    const once = ['personal idle', 'system expiry', 'system idle'];
    await idle.sweep(at(23));
    expect(about()).toEqual(once);

    expect(
      await keys.update(memberId, personal.key.id, {
        description: 'described',
      }),
    ).toMatchObject({ name: 'personal', description: 'described' });
    expect(
      await systemKeys.update(system.key.identityId, adminId, {
        ownerId: memberId,
      }),
    ).toMatchObject({ description: 'before', owner: { id: memberId } });
    expect(
      await systemKeys.update(system.key.identityId, adminId, {
        description: null,
      }),
    ).toMatchObject({ description: null });

    // Neither is reminded again, and both are disabled when their rule says.
    await idle.sweep(at(24));
    expect(about()).toEqual(once);
    await idle.sweep(at(31));
    expect((await keys.get(memberId, personal.key.id)).enabled).toBe(false);
    expect((await systemKeys.get(system.key.identityId)).enabled).toBe(false);
  });
  it('applies idle disabling to a personal key issued from the native sign-in endpoint', async () => {
    keysConfig = {
      allowSameAsMe: true,
      personalMaxDays: null,
      personalDefaultDays: 30,
      idleDisableDays: 30,
    };
    const disconnect = await connectOwnKeyPolicy(auth, keys);
    try {
      const response = await auth.handler(
        new Request(BASE_URL + '/api-key/create', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost',
            cookie: adminCookie,
          },
          body: JSON.stringify({ name: 'native personal key' }),
        }),
      );
      expect(response.status).toBe(200);
      const { id } = (await response.json()) as { id: string };
      const idle = new IdleKeys({
        connection: () => database.connection(),
        config: () => ({}),
        systemKeys,
      });
      const now = Date.now();
      await idle.sweep(new Date(now + 23 * DAY));
      await idle.sweep(new Date(now + 31 * DAY));
      expect((await keys.get(adminId, id)).enabled).toBe(false);
    } finally {
      disconnect();
    }
  });

  it('searches both kinds of key by literal name', async () => {
    const members = new MemberKeys({
      connection: () => database.connection(),
      keys,
    });
    for (const name of ['ci_deploy%key', 'ciXdeployYkey']) {
      const input = { name, expiresInDays: 30, permissions: readOrders };
      await keys.create(adminId, input, await keys.identityOf(adminId));
      await systemKeys.create(adminId, input);
    }
    for (const service of [members, systemKeys])
      for (const search of ['CI_DEPLOY%KEY', '_', '%'])
        expect(
          (await service.list({ search })).data.map((row) => row.name),
        ).toEqual(['ci_deploy%key']);
  });

  it('does not count an old request against a newly issued member key', async () => {
    const { key } = await keys.create(
      adminId,
      { name: 'rotated', expiresInDays: 30, permissions: readOrders },
      await keys.identityOf(adminId),
    );
    const members = new MemberKeys({
      connection: () => database.connection(),
      keys,
    });
    const old = new Date(Date.now() - 40 * DAY);
    await database
      .connection()
      .query.updateTable('apikey')
      .set({ lastRequest: old })
      .where('id', '=', key.id)
      .execute();
    const filter = { keyId: key.id, idleDays: 30 };
    expect((await members.list(filter)).total).toBe(0);
    await database
      .connection()
      .query.updateTable('apikey')
      .set({ createdAt: old })
      .where('id', '=', key.id)
      .execute();
    expect((await members.list(filter)).total).toBe(1);
  });
  it('keeps a system key enabled when its last use or its issued value changed after the scan', async () => {
    const created = await systemKeys.create(adminId, {
      name: 'active integration',
      ownerId: adminId,
      expiresInDays: 30,
      permissions: readOrders,
    });
    const connection = database.connection();
    const snapshot = () =>
      connection.query
        .selectFrom('apikey')
        .select(['id', 'createdAt', 'lastRequest'])
        .where('id', '=', created.key.id)
        .executeTakeFirstOrThrow<{
          id: string;
          createdAt: unknown;
          lastRequest: unknown;
        }>();
    await connection.query
      .updateTable('apikey')
      .set({ createdAt: new Date(Date.now() - DAY) })
      .where('id', '=', created.key.id)
      .execute();
    const unused = await snapshot();
    await connection.query
      .updateTable('apikey')
      .set({ lastRequest: new Date() })
      .where('id', '=', unused.id)
      .execute();
    const { identityId } = created.key;
    expect(
      await systemKeys.disableIfIdle(identityId, unused, 30, new Date()),
    ).toBe(false);
    const used = await snapshot();
    await systemKeys.rotate(identityId, adminId);
    expect(
      await systemKeys.disableIfIdle(identityId, used, 30, new Date()),
    ).toBe(false);
    expect((await systemKeys.get(identityId)).enabled).toBe(true);
    expect(
      (await systemKeys.events(identityId)).map(({ action }) => action),
    ).not.toContain('disable');
  });
});

describe('the records a system key may reach', () => {
  const composite = (quote: unknown, action = 'view') => ({
    grants: [
      {
        resource: { type: 'composite', id: 'shop.quotes' },
        actions: [{ action, policy: { type: 'composite', scopes: { quote } } }],
      },
    ],
  });

  it('are every record or chosen ones, never one counted from a person', () => {
    for (const quote of [
      'allRecords',
      { type: 'all' },
      { type: 'records', ids: ['q1'] },
      '',
    ])
      expect(() => assertSystemPermissions(composite(quote))).not.toThrow();
    for (const quote of [
      'recordsIOwn',
      { type: 'recordAccess', key: 'mine' },
      { type: 'recordAccess', key: 'allRecords', params: { field: 'x' } },
    ])
      expect(() => assertSystemPermissions(composite(quote))).toThrow(
        expect.objectContaining({ code: 'SYSTEM_KEY_SCOPE' }),
      );
    // A level relative to a person neither.
    expect(() =>
      assertSystemPermissions({
        grants: [
          {
            resource: { type: 'rel', id: 'rel.apps' },
            actions: [{ action: 'deploy.related' }],
          },
        ],
      }),
    ).toThrow(expect.objectContaining({ code: 'SYSTEM_KEY_SCOPE' }));
  });
});
