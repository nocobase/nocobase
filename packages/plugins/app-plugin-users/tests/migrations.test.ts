import { fileURLToPath } from 'node:url';

import { createMigrator, type MigrationContext } from '@nocobase/db';
import { expect, it } from 'vitest';
import grantsMigration from '../database/migrations/202612130001_user_management_grants.js';
import { authorizationMigrations } from './fixtures/migrations.js';
import {
  createTestDatabase,
  describeMigration,
} from '@nocobase/app-testing/server';

const source = (packageName: string, directory: string) => ({
  packageName,
  directory: fileURLToPath(new URL(directory, import.meta.url)),
});

describeMigration('202611110001_user_invitation_locale', {
  sources: [
    source(
      '@nocobase/app-plugin-authentication',
      '../../app-plugin-authentication/database/migrations',
    ),
    source('@nocobase/app-plugin-users', '../database/migrations'),
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('userInvitations').toHaveField('locale', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('userInvitations').not.toHaveField('locale');
    await expectCollection('userInvitations').toHaveField('tokenHash');
  },
});

it('migrates the directory, named profiles, hidden roles and keys once and restores them on rollback', async () => {
  const fixture = await createTestDatabase();
  try {
    await createMigrator({
      database: fixture.database,
      sources: [
        authorizationMigrations,
        source(
          '@nocobase/app-plugin-authentication',
          '../../app-plugin-authentication/database/migrations',
        ),
        source(
          '@nocobase/app-plugin-api-keys',
          '../../app-plugin-api-keys/database/migrations',
        ),
      ],
    }).latest();
    const connection = fixture.database.connection();
    const { builder, query } = connection;
    const context = {
      builder,
      query,
      connection,
    } as unknown as MigrationContext;
    const dates = { createdAt: new Date(), updatedAt: new Date() };
    const old = (id: string, ...actions: string[]) => ({
      resource: { type: 'user', id },
      actions: actions.map((action) => ({ action })),
    });
    const grants = [
      old('*', 'read', 'invite', 'create', 'reset-password'),
      old('alice', 'update'),
      old('bob', 'update'),
    ];
    const roles = 'authorizationPermissionSets';
    for (const key of ['operator', 'system-key-directory'])
      await query
        .insertInto(roles)
        .values({ ...dates, key, id: key, grants: JSON.stringify(grants) })
        .execute();
    const permissions = JSON.stringify({ $v: '2', grants });
    await query
      .insertInto('apikey')
      .values({
        ...dates,
        id: 'directory',
        key: 'unused-hash',
        referenceId: 'owner',
        permissions,
      })
      .execute();
    const digest = JSON.stringify({
      grants: [JSON.stringify(['user', '*', 'read', null])],
      objects: {},
    });
    await query
      .insertInto('apiKeySystemKeys')
      .values({
        ...dates,
        identityId: 'directory',
        keyId: 'directory',
        importRequest: digest,
      })
      .execute();
    const read = (table: string) =>
      query.selectFrom(table).selectAll().executeTakeFirstOrThrow();
    const role = (key = 'operator') =>
      query
        .selectFrom(roles)
        .selectAll()
        .where('key', '=', key)
        .executeTakeFirstOrThrow();
    const parse = (value: unknown) =>
      typeof value === 'string' ? JSON.parse(value) : value;
    await grantsMigration.up(context);
    const revision = (await role()).revision;
    expect(revision).not.toBe('initial');
    await grantsMigration.up(context);
    expect((await role()).revision).toBe(revision);
    const resource = { type: 'resource', id: 'users' };
    const all = { type: 'composite', scopes: { user: 'allRecords' } };
    const view = { action: 'view', policy: all };
    expect(parse((await role()).grants)).toEqual([
      {
        resource,
        actions: [
          view,
          { action: 'invite' },
          { action: 'create' },
          { action: 'resetPassword', policy: all },
          {
            action: 'edit',
            policy: {
              type: 'composite',
              scopes: { user: { type: 'records', ids: ['alice', 'bob'] } },
            },
          },
        ],
      },
      {
        resource: { type: 'page', id: 'settings.users' },
        actions: [{ action: 'access' }],
      },
    ]);
    expect(parse((await role('system-key-directory')).grants)).toEqual([
      { resource, actions: [view] },
    ]);
    expect(parse((await read('apikey')).permissions).grants).toEqual([
      { resource, actions: [view] },
    ]);
    expect(parse((await read('apiKeySystemKeys')).importRequest)).toEqual({
      grants: [JSON.stringify(['resource', 'users', 'view', null])],
      objects: {},
    });
    await grantsMigration.down!(context);
    expect(parse((await role()).grants)).toEqual(grants);
    expect((await role()).revision).not.toBe(revision);
    expect((await read('apikey')).permissions).toBe(permissions);
    expect((await read('apiKeySystemKeys')).importRequest).toBe(digest);
    expect(await builder.hasCollection('userAuthorizationJournal')).toBe(false);
  } finally {
    await fixture.destroy();
  }
});

describeMigration('202612130003_user_record_scopes', {
  sources: [
    source(
      '@nocobase/app-plugin-authentication',
      '../../app-plugin-authentication/database/migrations',
    ),
    authorizationMigrations,
    source('@nocobase/app-plugin-users', '../database/migrations'),
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('user').toHaveField('departmentId', {
      nullable: true,
    });
    await expectCollection('user').toHaveField('isProtected', {
      nullable: false,
    });
    await expectCollection('user').toHaveField('level', { nullable: false });
  },
  down: async ({ expectCollection }) => {
    for (const field of ['departmentId', 'isProtected', 'level'])
      await expectCollection('user').not.toHaveField(field);
  },
});

describeMigration('202612180002_user_directory_indexes', {
  sources: [
    source(
      '@nocobase/app-plugin-authentication',
      '../../app-plugin-authentication/database/migrations',
    ),
    authorizationMigrations,
    source('@nocobase/app-plugin-users', '../database/migrations'),
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('userInvitations').toHaveIndex([
      'status',
      'createdAt',
      'id',
    ]);
    for (const field of ['departmentId', 'isProtected', 'level'])
      await expectCollection('user').toHaveIndex([field]);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('userInvitations').not.toHaveIndex([
      'status',
      'createdAt',
      'id',
    ]);
    await expectCollection('userInvitations').toHaveIndex(['email', 'status']);
    for (const field of ['departmentId', 'isProtected', 'level']) {
      await expectCollection('user').not.toHaveIndex([field]);
      await expectCollection('user').toHaveField(field);
    }
  },
});
