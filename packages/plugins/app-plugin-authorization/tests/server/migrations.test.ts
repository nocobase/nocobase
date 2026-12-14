// @vitest-environment node

import { fileURLToPath } from 'node:url';

import {
  createMigrator,
  createSeeder,
  validateMigrations,
  validateSeeds,
} from '@nocobase/db';
import {
  createTestDatabase,
  describeMigration,
} from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';
import dataRules from '../../database/migrations/202612130002_authorization_data_rules.js';
import pluginGrants from '../../database/migrations/202612130002_authorization_plugin_grants.js';
import { defineAuthorizationMigrationV1 } from '../../server/migration-v1.js';
import {
  migratePlugins,
  migrationContext,
  pluginMigrations,
} from '../helpers/database-fixture.js';

const PERMISSION_SET_COLLECTIONS = [
  'authorizationPermissionSets',
  'authorizationPermissionSetAssignments',
] as const;

describe('@nocobase/app-plugin-authorization database', () => {
  it('loads the permission set migrations and the built-in role seeds', async () => {
    const migrationsDirectory = fileURLToPath(
      new URL('../../database/migrations', import.meta.url),
    );
    const seedsDirectory = fileURLToPath(
      new URL('../../database/seeds', import.meta.url),
    );

    await expect(
      validateMigrations(migrationsDirectory),
    ).resolves.toMatchObject([
      { name: '202608210001_create_permission_set_tables' },
      { name: '202610150001_authorization_permission_set_revision' },
      { name: dataRules.name },
      { name: '202612130002_authorization_plugin_grants' },
      { name: '202612140001_authorization_role_grants' },
    ]);
    await expect(validateSeeds(seedsDirectory)).resolves.toMatchObject([
      {
        name: '202608240001_authorization_create_root_set',
      },
      {
        name: '202608250002_authorization_create_member_set',
      },
      { name: '202611010001_authorization_explicit_member_assignments' },
    ]);
  });

  it('assigns the root permission set to the configured initial administrator', async () => {
    const testDatabase = await createTestDatabase();
    const { database } = testDatabase;
    const source = (plugin: string, kind: 'migrations' | 'seeds') => ({
      packageName: `@nocobase/${plugin}`,
      directory: fileURLToPath(
        new URL(`../../../${plugin}/database/${kind}`, import.meta.url),
      ),
    });
    try {
      await createMigrator({
        database,
        sources: [
          source('app-plugin-authentication', 'migrations'),
          source('app-plugin-authorization', 'migrations'),
        ],
      }).latest();
      const query = database.connection().query;
      await query
        .insertInto('user')
        .values({
          id: 'initial-admin',
          name: 'Custom administrator',
          username: 'custom.admin',
          email: 'admin@example.com',
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
      const seeder = createSeeder({
        database,
        sources: [source('app-plugin-authorization', 'seeds')],
        config: {
          get<T>(key: string): T | undefined {
            return (
              key === 'users.initialAdmin.username' ? 'Custom.Admin' : undefined
            ) as T | undefined;
          },
        },
      });
      await seeder.run();
      await seeder.run();
      expect(
        await query
          .selectFrom('authorizationPermissionSetAssignments')
          .select(['subjectId', 'permissionSetKey'])
          .where('permissionSetKey', '=', 'root')
          .execute(),
      ).toEqual([{ subjectId: 'initial-admin', permissionSetKey: 'root' }]);
    } finally {
      await testDatabase.destroy();
    }
  });
});

describeMigration('202608210001_create_permission_set_tables', {
  sources: [pluginMigrations('app-plugin-authorization')],
  up: async ({ expectCollection }) => {
    for (const name of PERMISSION_SET_COLLECTIONS) {
      await expectCollection(name).toExist();
    }
  },
  down: async ({ expectCollection }) => {
    for (const name of PERMISSION_SET_COLLECTIONS) {
      await expectCollection(name).not.toExist();
    }
  },
});

// The migration carries existing roles forward, rolls back and applies again.
describeMigration('202610150001_authorization_permission_set_revision', {
  sources: [pluginMigrations('app-plugin-authorization')],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('authorizationPermissionSets')
      .values({
        id: 'revision-migration',
        key: 'revision-migration',
        grants: '[]',
        title: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('authorizationPermissionSets').toHaveField(
      'revision',
      { nullable: false, length: 64 },
    );
    const row = await connection.query
      .selectFrom('authorizationPermissionSets')
      .select(['revision'])
      .where('key', '=', 'revision-migration')
      .executeTakeFirst();
    expect(row?.revision).toBe('initial');
  },
  down: async ({ expectCollection }) => {
    await expectCollection('authorizationPermissionSets').not.toHaveField(
      'revision',
    );
  },
});

const grant = (type: string, id: string, ...actions: string[]) => ({
  resource: { type, id },
  actions: actions.map((action) => ({ action })),
});
const oldGrants = [
  grant('page', 'database-explorer', 'access'),
  grant('page', 'file-storage', 'access'),
  grant('settings', 'file-storage', 'check'),
  grant('settings', 'authentication.settings', 'read'),
  grant('settings', 'personalApiKeys', 'create'),
  grant('settings', 'config.application', 'read', 'update'),
  grant('kb', 'kb.knowledge', 'read.related', 'edit.all'),
  grant('settings', 'kb.indexing', 'configure', 'rebuild'),
  grant('tableViews', 'tableViews', 'publish'),
  grant('settings', 'demoMode.data', 'manage'),
  grant('settings', 'demoMode.configuration', 'configure'),
  grant('custom', 'host', 'view'),
];
const decode = (value: unknown): unknown =>
  typeof value === 'string' ? JSON.parse(value) : value;

describeMigration('202612130002_authorization_plugin_grants', {
  sources: [pluginMigrations('app-plugin-authorization')],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('authorizationPermissionSets')
      .values({
        key: 'wildcard',
        id: 'wildcard',
        grants: JSON.stringify([grant('page', '*', 'access')]),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
    for (const key of ['operator', 'system-key-import']) {
      await connection.query
        .insertInto('authorizationPermissionSets')
        .values({
          key,
          id: key,
          grants: JSON.stringify(oldGrants),
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
    }
  },
  up: async ({ connection }) => {
    const read = () =>
      connection.query
        .selectFrom('authorizationPermissionSets')
        .select(['key', 'grants', 'revision'])
        .orderBy('key')
        .execute();
    const rows = await read();
    expect(decode(rows[0]!.grants)).toEqual([
      grant('resource', 'databaseExplorer', 'read'),
      grant('page', 'settings.databaseExplorer', 'access'),
      grant('resource', 'fileStorage', 'read', 'check'),
      grant('page', 'settings.fileStorage', 'access'),
      grant('resource', 'authentication.settings', 'read'),
      grant('page', 'settings.authentication', 'access'),
      grant('resource', 'personalApiKeys', 'create'),
      grant('resource', 'config.application', 'read', 'manage'),
      grant('page', 'settings.config', 'access'),
      grant('resource', 'kb.knowledge', 'read.related', 'edit.all'),
      grant('resource', 'kb.indexing', 'manage', 'rebuild'),
      grant('resource', 'tableViews', 'publish'),
      grant('resource', 'demoMode.data', 'manage'),
      grant('resource', 'demoMode.configuration', 'manage'),
      grant('custom', 'host', 'view'),
    ]);
    expect(decode(rows[1]!.grants)).toEqual([
      grant('resource', 'fileStorage', 'check'),
      grant('resource', 'config.application', 'read', 'manage'),
      grant('resource', 'kb.knowledge', 'read.related'),
      grant('resource', 'kb.indexing', 'rebuild'),
      grant('resource', 'tableViews', 'publish'),
      grant('custom', 'host', 'view'),
    ]);
    expect(decode(rows[2]!.grants)).toEqual([
      grant('page', '*', 'access'),
      grant('resource', 'databaseExplorer', 'read'),
      grant('resource', 'fileStorage', 'read'),
    ]);
    await pluginGrants.up(migrationContext(connection));
    expect(await read()).toEqual(rows);
  },
  down: async ({ connection }) => {
    const rows = await connection.query
      .selectFrom('authorizationPermissionSets')
      .select('grants')
      .orderBy('key')
      .execute();
    expect(rows.map((row) => decode(row.grants))).toEqual([
      oldGrants,
      oldGrants,
      [grant('page', '*', 'access')],
    ]);
  },
});

// Role administration moves from the former settings item to its resource and page, and back on rollback.
const legacyRoleGrants = [
  {
    resource: { type: 'settings', id: 'authorization.permission-sets' },
    actions: [{ action: 'read' }, { action: 'update' }, { action: 'assign' }],
  },
];
describeMigration('202612140001_authorization_role_grants', {
  sources: [pluginMigrations('app-plugin-authorization')],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('authorizationPermissionSets')
      .values({
        id: 'role-admin',
        // Without the API keys plugin no permission set is a system key's, whatever its name.
        key: 'system-key-role-admin',
        grants: JSON.stringify(legacyRoleGrants),
        title: null,
        revision: 'initial',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  },
  up: async ({ connection }) => {
    const row = await connection.query
      .selectFrom('authorizationPermissionSets')
      .select(['grants'])
      .where('key', '=', 'system-key-role-admin')
      .executeTakeFirstOrThrow();
    const grants: unknown =
      typeof row.grants === 'string' ? JSON.parse(row.grants) : row.grants;
    expect(grants).toEqual([
      {
        resource: { type: 'resource', id: 'authorization.roles' },
        actions: [{ action: 'view' }, { action: 'edit' }, { action: 'assign' }],
      },
      {
        resource: { type: 'page', id: 'settings.roles' },
        actions: [{ action: 'access' }],
      },
    ]);
  },
  down: async ({ connection }) => {
    const row = await connection.query
      .selectFrom('authorizationPermissionSets')
      .select(['grants'])
      .where('key', '=', 'system-key-role-admin')
      .executeTakeFirstOrThrow();
    const grants: unknown =
      typeof row.grants === 'string' ? JSON.parse(row.grants) : row.grants;
    expect(grants).toEqual(legacyRoleGrants);
  },
});

it('moves role grants for roles and exempt roles alike, removes them only from real system keys, and rolls back', async () => {
  const fixture = await createTestDatabase();
  try {
    await migratePlugins(
      fixture.database,
      'app-plugin-authorization',
      'app-plugin-api-keys',
    );
    const context = migrationContext(fixture.database.connection());
    const { query } = context;
    const old = [
      {
        resource: { type: 'settings', id: 'authorization.permission-sets' },
        actions: [{ action: 'read' }, { action: 'assign' }],
      },
    ];
    const dates = { createdAt: new Date(), updatedAt: new Date() };
    // A role, a role only named like a system key, and a real system key's set.
    for (const key of ['staff', 'system-key-exempt', 'system-key-real'])
      await query
        .insertInto('authorizationPermissionSets')
        .values({ ...dates, id: key, key, grants: JSON.stringify(old) })
        .execute();
    await query
      .insertInto('apikey')
      .values({ ...dates, id: 'key-real', key: 'hash', referenceId: 'owner' })
      .execute();
    await query
      .insertInto('apiKeySystemKeys')
      .values({ ...dates, identityId: 'real', keyId: 'key-real' })
      .execute();
    const migration = (
      await import('../../database/migrations/202612140001_authorization_role_grants.js')
    ).default;
    const grantsOf = async (key: string): Promise<unknown> => {
      const row = await query
        .selectFrom('authorizationPermissionSets')
        .select(['grants'])
        .where('key', '=', key)
        .executeTakeFirstOrThrow();
      return typeof row.grants === 'string'
        ? JSON.parse(row.grants)
        : row.grants;
    };
    const migrated = [
      {
        resource: { type: 'resource', id: 'authorization.roles' },
        actions: [{ action: 'view' }, { action: 'assign' }],
      },
      {
        resource: { type: 'page', id: 'settings.roles' },
        actions: [{ action: 'access' }],
      },
    ];
    await migration.up(context);
    // Applying it again changes nothing.
    await migration.up(context);
    expect(await grantsOf('staff')).toEqual(migrated);
    expect(await grantsOf('system-key-exempt')).toEqual(migrated);
    // Role administration is for people only, and a key never opens a page.
    expect(await grantsOf('system-key-real')).toEqual([]);
    await migration.down!(context);
    for (const key of ['staff', 'system-key-exempt', 'system-key-real'])
      expect(await grantsOf(key)).toEqual(old);
  } finally {
    await fixture.destroy();
  }
});

it('replays and rolls back grants, key scopes and imports, data rules and agent actions without granting keys a page', async () => {
  const fixture = await createTestDatabase();
  try {
    await migratePlugins(
      fixture.database,
      'app-plugin-authorization',
      'app-plugin-api-keys',
      'app-plugin-authz-default-access',
      'app-plugin-authz-sharing-rules',
      'app-plugin-authz-restriction-rules',
    );
    const context = migrationContext(fixture.database.connection());
    const { builder, query } = context;
    await builder.createCollection('exampleSettings', (c) => {
      c.string('key', { length: 128 }).primary();
      c.json('value');
      c.datetime('updatedAt');
    });
    await builder.createCollection('agAgents', (c) => {
      c.string('id', { length: 64 }).primary();
      c.json('actions');
      c.integer('revision');
      c.datetime('updatedAt');
    });
    const old = { type: 'settings', id: 'directory' };
    const resource = { type: 'resource', id: 'users' };
    const page = { type: 'page', id: 'settings.users', action: 'access' };
    const view = { ...resource, action: 'view' };
    const edit = { ...resource, action: 'edit' };
    const audit: unknown[] = [];
    const migration = defineAuthorizationMigrationV1({
      name: '202612130001_example_grants',
      journal: 'exampleSettings',
      mappings: [
        { from: { ...old, action: 'read' }, to: [view, page] },
        { from: { ...old, action: 'manage' }, to: [edit] },
      ],
      humanOnly: [edit],
      audit: (event) => audit.push(event),
    });
    const dates = { createdAt: new Date(), updatedAt: new Date() };
    const grants = [
      { resource: old, actions: [{ action: 'read' }, { action: 'manage' }] },
      {
        resource: { type: 'page', id: 'other' },
        actions: [{ action: 'access' }],
      },
    ];
    const permissions = JSON.stringify({
      $v: '2',
      grants,
      objects: { directory: ['42'] },
    });
    const importRequest = JSON.stringify({
      grants: grants
        .flatMap((g) =>
          g.actions.map((a) =>
            JSON.stringify([g.resource.type, g.resource.id, a.action, null]),
          ),
        )
        .sort(),
      objects: { directory: ['42'] },
    });
    const insert = (table: string, row: Record<string, unknown>) =>
      query.insertInto(table).values(row).execute();
    const read = (table: string) =>
      query.selectFrom(table).selectAll().executeTakeFirstOrThrow();
    const roles = 'authorizationPermissionSets';
    const rules = [
      'authorizationDefaultAccessRules',
      'authorizationSharingRules',
      'authorizationRestrictionRules',
    ];
    await insert(roles, {
      ...dates,
      key: 'member',
      id: '1',
      grants: JSON.stringify(grants),
    });
    await insert('apikey', {
      ...dates,
      id: 'key-id',
      key: 'unused-hash',
      referenceId: 'owner',
      permissions,
      metadata: JSON.stringify({
        description: 'private',
        permissions: { grants },
      }),
    });
    await insert('apiKeySystemKeys', {
      ...dates,
      identityId: 'system',
      keyId: 'key-id',
      importRequest,
    });
    await insert('agAgents', {
      id: 'agent',
      revision: 2,
      actions: JSON.stringify(['directory/read', 'directory/manage']),
    });
    for (const table of rules)
      await insert(table, {
        ...dates,
        id: 'rule',
        key: 'rule',
        resourceType: old.type,
        resourceId: old.id,
        actions: JSON.stringify([{ action: 'read', scopeKey: 'people' }]),
      });
    const json = (value: unknown): unknown =>
      typeof value === 'string' ? JSON.parse(value) : value;
    await migration.up(context);
    const revision = (await read(roles)).revision;
    expect(revision).not.toBe('initial');
    await migration.up(context);
    expect((await read(roles)).revision).toBe(revision);
    expect(json((await read(roles)).grants)).toEqual([
      { resource, actions: [{ action: 'view' }, { action: 'edit' }] },
      {
        resource: { type: 'page', id: page.id },
        actions: [{ action: 'access' }],
      },
      grants[1],
    ]);
    const onlyView = [{ resource, actions: [{ action: 'view' }] }];
    expect(json((await read('apikey')).permissions)).toEqual({
      $v: '2',
      grants: onlyView,
      objects: { users: ['42'] },
    });
    expect(json((await read('apikey')).metadata)).toEqual({
      description: 'private',
      permissions: { grants: onlyView },
    });
    expect(json((await read('apiKeySystemKeys')).importRequest)).toEqual({
      grants: [JSON.stringify(['resource', 'users', 'view', null])],
      objects: { users: ['42'] },
    });
    expect(audit).toHaveLength(2);
    expect(audit[0]).toMatchObject({
      keyId: 'key-id',
      removed: expect.arrayContaining([
        expect.objectContaining({ reason: 'page' }),
        expect.objectContaining({ reason: 'humanOnly' }),
      ]),
    });
    expect(JSON.stringify(audit)).not.toMatch(/unused-hash|private/);
    for (const table of rules) {
      const row = await read(table);
      expect(row).toMatchObject({
        resourceType: 'resource',
        resourceId: 'users',
      });
      expect(json(row.actions)).toEqual([
        { action: 'view', scopeKey: 'people' },
      ]);
    }
    expect(json((await read('agAgents')).actions)).toEqual(['users/view']);
    await migration.down!(context);
    await migration.down!(context);
    expect(json((await read(roles)).grants)).toEqual(grants);
    expect((await read(roles)).revision).not.toBe(revision);
    expect((await read('apikey')).permissions).toBe(permissions);
    expect((await read('apiKeySystemKeys')).importRequest).toBe(importRequest);
    expect(json((await read('agAgents')).actions)).toEqual([
      'directory/read',
      'directory/manage',
    ]);
    expect((await read('agAgents')).revision).toBe(4);
    for (const table of rules)
      expect(await read(table)).toMatchObject({
        resourceType: 'settings',
        resourceId: 'directory',
      });
    await migration.up(context);
    await query
      .updateTable(roles)
      .set({ grants: '[]' })
      .where('id', '=', '1')
      .execute();
    await expect(migration.down!(context)).rejects.toThrow(
      'Authorization data changed',
    );
    expect(json((await read(roles)).grants)).toEqual([]);
  } finally {
    await fixture.destroy();
  }
});

const ruleTables = [
  'authorizationDefaultAccessRules',
  'authorizationSharingRules',
  'authorizationRestrictionRules',
];
describeMigration(dataRules.name, {
  sources: [
    'app-plugin-authorization',
    'app-plugin-authz-default-access',
    'app-plugin-authz-sharing-rules',
    'app-plugin-authz-restriction-rules',
  ].map(pluginMigrations),
  before: async ({ connection: { query } }) => {
    const dates = { createdAt: new Date(), updatedAt: new Date() };
    for (const table of ruleTables) {
      await query
        .insertInto(table)
        .values({
          id: '1',
          key: 'one',
          ...dates,
          resourceType: 'composite',
          resourceId: 'users',
          actions: JSON.stringify([
            {
              action: 'read',
              scopeKey: 'users',
              selection: { type: 'records', ids: ['a'] },
            },
          ]),
        })
        .execute();
    }
    await query
      .insertInto('authorizationPermissionSets')
      .values({
        id: '1',
        key: 'operator',
        ...dates,
        grants: JSON.stringify([
          {
            resource: { type: 'settings', id: 'authorization.default-access' },
            actions: [{ action: 'read' }, { action: 'update' }],
          },
        ]),
      })
      .execute();
  },
  up: async ({ connection }) => {
    const { query } = connection;
    await dataRules.up(migrationContext(connection));
    for (const table of ruleTables) {
      const row = await query
        .selectFrom(table)
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(row).toMatchObject({
        resourceType: 'resource',
        resourceId: 'users',
      });
      expect(
        typeof row.actions === 'string' ? JSON.parse(row.actions) : row.actions,
      ).toEqual([
        {
          action: 'view',
          scopeKey: 'user',
          selection: { type: 'records', ids: ['a'] },
        },
      ]);
    }
    const { grants } = await query
      .selectFrom('authorizationPermissionSets')
      .select('grants')
      .executeTakeFirstOrThrow();
    expect(typeof grants === 'string' ? JSON.parse(grants) : grants).toEqual(
      expect.arrayContaining([
        {
          resource: { type: 'resource', id: 'authorization.defaultAccess' },
          actions: expect.arrayContaining([
            { action: 'view' },
            { action: 'edit' },
          ]),
        },
        {
          resource: { type: 'page', id: 'settings.defaultAccess' },
          actions: [{ action: 'access' }],
        },
      ]),
    );
  },
  down: async ({ connection: { query } }) => {
    for (const table of ruleTables) {
      const row = await query
        .selectFrom(table)
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(row).toMatchObject({
        resourceType: 'composite',
        resourceId: 'users',
      });
      expect(
        typeof row.actions === 'string' ? JSON.parse(row.actions) : row.actions,
      ).toMatchObject([{ action: 'read', scopeKey: 'users' }]);
    }
  },
});
