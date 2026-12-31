import { randomBytes } from 'node:crypto';
import {
  createSecretsService,
  secretsServiceToken,
} from '@nocobase/app-server/secrets';
import { createMigrator } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { createTestDatabase } from '@nocobase/app-testing/server';
import { it } from 'vitest';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect, vi } from 'vitest';

// Creating the tables takes Oracle some twenty seconds, and this test creates them twice.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle') {
  vi.setConfig({ testTimeout: 180_000 });
}

const TABLES = [
  'userSyncDepartments',
  'userSyncUsers',
  'userSyncRuns',
  'userSyncRunItems',
  'userSyncDecisions',
];
// `account.accountId` is as long: a shorter column would not hold what signing in has written.
const externalId = 'x'.repeat(320);
const at = new Date('2026-12-29T08:00:00.000Z');

describeMigration('202612290003_create_user_sync', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-authentication',
      directory: path.join(
        path.dirname(
          createRequire(import.meta.url).resolve(
            '@nocobase/app-plugin-authentication/package.json',
          ),
        ),
        'database/migrations',
      ),
    },
    {
      packageName: '@nocobase/app-plugin-user-sync',
      directory: fileURLToPath(
        new URL('../../database/migrations', import.meta.url),
      ),
    },
  ],
  up: async ({ connection, expectCollection }) => {
    for (const table of TABLES) await expectCollection(table).toExist();
    const insert = (table: string, values: Record<string, unknown>) =>
      connection.query.insertInto(table).values(values).execute();
    const run = (id: string, activeSlot: number | null) => ({
      id,
      sourceId: 'source',
      sourceName: 'Company AD',
      status: activeSlot ? 'draft' : 'finished',
      activeSlot,
      actorId: 'admin',
      actorName: 'Admin',
      settings: JSON.stringify({ users: true }),
      startedAt: at,
      updatedAt: at,
    });
    // Any number of finished syncs, and one that is not.
    await insert('userSyncRuns', run('done-1', null));
    await insert('userSyncRuns', run('done-2', null));
    await insert('userSyncRuns', run('active', 1));
    await expect(insert('userSyncRuns', run('second', 1))).rejects.toThrow();
    const counts = await connection.query
      .selectFrom('userSyncRuns')
      .select(['createdCount', 'complete'])
      .where('id', '=', 'active')
      .executeTakeFirstOrThrow();
    expect(Number(counts.createdCount)).toBe(0);
    expect(Boolean(counts.complete)).toBe(false);

    const user = (id: string, ownedUserId: string | null) => ({
      id,
      sourceId: id,
      externalId,
      userId: 'ada',
      ownedUserId,
      createdBySync: true,
      linkedAt: at,
      assignmentIds: JSON.stringify([]),
      identityKey: 'key',
      sourceState: 'active',
      lastSeenAt: at,
    });
    await insert('userSyncUsers', user('one', null));
    await insert('userSyncUsers', user('two', null));
    await insert('userSyncUsers', user('three', 'ada'));
    // Only one source updates an account.
    await expect(
      insert('userSyncUsers', user('four', 'ada')),
    ).rejects.toThrow();

    const department = (id: string, kind: string) => ({
      id,
      sourceId: 'source',
      kind,
      externalId,
      departmentId: id,
      lastSeenAt: at,
    });
    await insert('userSyncDepartments', department('a', 'source'));
    await insert('userSyncDepartments', department('b', 'container'));
    await expect(
      insert('userSyncDepartments', department('c', 'source')),
    ).rejects.toThrow();

    // A plan of some thousand departments does not fit a 64 KB text column.
    const data = { names: Array.from({ length: 9000 }, (_, i) => `Team ${i}`) };
    await insert('userSyncRunItems', {
      id: 'item',
      runId: 'active',
      kind: 'user',
      externalId,
      position: 0,
      notes: JSON.stringify([]),
      data: JSON.stringify(data),
    });
    const item = await connection.query
      .selectFrom('userSyncRunItems')
      .select('data')
      .executeTakeFirstOrThrow();
    expect(
      typeof item.data === 'string' ? JSON.parse(item.data) : item.data,
    ).toEqual(data);
    await insert('userSyncDecisions', {
      id: 'decision',
      runId: 'done-1',
      sourceId: 'source',
      kind: 'user',
      externalId,
      matches: JSON.stringify([]),
      reason: 'sameName',
      action: 'create',
      actorId: 'admin',
      actorName: 'Admin',
      createdAt: at,
    });
    // The items of a discarded sync go with it.
    await connection.query
      .deleteFrom('userSyncRuns')
      .where('id', '=', 'active')
      .execute();
    expect(
      await connection.query
        .selectFrom('userSyncRunItems')
        .select('id')
        .execute(),
    ).toEqual([]);
  },
  down: async ({ expectCollection }) => {
    for (const table of TABLES) await expectCollection(table).not.toExist();
    await expectCollection('user').toExist();
  },
});

const sources = [
  {
    packageName: '@nocobase/app-plugin-config',
    directory: fileURLToPath(
      new URL(
        '../../../app-plugin-config/database/migrations',
        import.meta.url,
      ),
    ),
  },
  {
    packageName: '@nocobase/app-plugin-authentication',
    directory: path.join(
      path.dirname(
        createRequire(import.meta.url).resolve(
          '@nocobase/app-plugin-authentication/package.json',
        ),
      ),
      'database/migrations',
    ),
  },
  {
    packageName: '@nocobase/app-plugin-user-sync',
    directory: fileURLToPath(
      new URL('../../database/migrations', import.meta.url),
    ),
  },
];
const migration = '202612310001_create_user_sync_sources';
describeMigration(migration, {
  sources,
  async before({ connection }) {
    await connection.query
      .insertInto('configEntries')
      .values({
        path: 'userSync.sources.fileonly.confirmedRunId',
        value: 'legacy',
        updatedAt: at,
      })
      .execute();
    for (const [field, value] of Object.entries({
      name: 'Office',
      sourceType: 'ldap',
      connectionMode: 'authenticator',
      authenticator: 'office',
    }))
      await connection.query
        .insertInto('configEntries')
        .values({
          path: 'userSync.sources.ab12.' + field,
          value,
          updatedAt: at,
        })
        .execute();
  },
  async up({ connection, expectCollection }) {
    await expectCollection('userSyncSources').toExist();
    expect(
      await connection.query
        .selectFrom('userSyncSources')
        .select(['id', 'authenticator'])
        .execute(),
    ).toEqual([{ id: 'ab12', authenticator: 'office' }]);
    expect(
      await connection.query
        .selectFrom('configEntries')
        .select(['path'])
        .execute(),
    ).toEqual([]);
  },
  async down({ connection, expectCollection }) {
    await expectCollection('userSyncSources').not.toExist();
    expect(
      await connection.query
        .selectFrom('configEntries')
        .select(['path'])
        .execute(),
    ).toHaveLength(4);
    await expectCollection('userSyncUsers').toExist();
  },
});

it('round trips sealed AD and HR settings with no source plugins loaded', async () => {
  const db = await createTestDatabase();
  try {
    const {
      database,
      connection: { query },
    } = db;
    const container = new ServiceContainer();
    const secrets = createSecretsService({
      keys: [{ version: 1, key: randomBytes(32).toString('hex') }],
    });
    container.instance(secretsServiceToken, secrets);
    const migrator = createMigrator({ database, sources, container });
    await migrator.upTo('202612290003_create_user_sync');
    const purpose = '@nocobase/app-plugin-config/entry';
    const legacy: Record<string, unknown> = {
      'ad.name': 'Office',
      'ad.sourceType': 'ldap',
      'ad.connectionMode': 'authenticator',
      'ad.authenticator': 'office',
      'ad.options.baseDn': 'dc=office',
      'hr.name': 'Staff',
      'hr.sourceType': 'hr',
      'hr.connectionMode': 'standalone',
      'hr.connection.apiKey': 'private-key',
      'hr.options.nested.key': 'private-option',
      'hr.users.enabled': true,
    };
    for (const [key, value] of Object.entries(legacy)) {
      const path = 'userSync.sources.' + key;
      const sealed = key.includes('.connection.') || key.includes('.options.');
      await query
        .insertInto('configEntries')
        .values({
          path,
          value: sealed ? null : value,
          sealedValue: sealed
            ? secrets.seal(JSON.stringify(value), { purpose, aad: [path] })
            : null,
          updatedAt: at,
        })
        .execute();
    }
    await query
      .insertInto('userSyncDepartments')
      .values({
        id: 'link',
        sourceId: 'ad',
        externalId: 'sales',
        kind: 'source',
        departmentId: 'sales1',
        lastSeenAt: at,
      })
      .execute();
    // MySQL commits DDL immediately. A failed preflight must not strand a partially populated table.
    const missing = 'userSync.sources.hr.connectionMode';
    await query
      .deleteFrom('configEntries')
      .where('path', '=', missing)
      .execute();
    await expect(migrator.upTo(migration)).rejects.toThrow(
      /Incomplete stored source/,
    );
    expect(
      await query.selectFrom('configEntries').select(['path']).execute(),
    ).toHaveLength(Object.keys(legacy).length - 1);
    await query
      .insertInto('configEntries')
      .values({
        path: missing,
        value: legacy['hr.connectionMode'],
        updatedAt: at,
      })
      .execute();
    for (let i = 0; i < 2; i++) {
      await migrator.upTo(migration);
      const rows = await query
        .selectFrom('userSyncSources')
        .select(['id', 'settings', 'sealedSettings'])
        .execute<{ id: string; sealedSettings: string }>();
      expect(JSON.stringify(rows)).not.toContain('private-');
      expect(
        await query.selectFrom('configEntries').select(['path']).execute(),
      ).toEqual([]);
      expect(
        Object.fromEntries(
          rows.map(({ id, sealedSettings }) => [
            id,
            JSON.parse(
              secrets.open(sealedSettings, {
                purpose: 'userSync.source',
                aad: [id],
              }),
            ),
          ]),
        ),
      ).toEqual({
        ad: { options: { baseDn: 'dc=office' } },
        hr: {
          connection: { apiKey: 'private-key' },
          options: { nested: { key: 'private-option' } },
        },
      });
      expect(
        await query
          .selectFrom('userSyncDepartments')
          .select(['sourceId', 'departmentId'])
          .execute(),
      ).toEqual([{ sourceId: 'ad', departmentId: 'sales1' }]);
      if (i === 0) {
        expect((await migrator.rollback()).rolledBack).toEqual([migration]);
        const restored = await query
          .selectFrom('configEntries')
          .select(['path', 'value', 'sealedValue'])
          .execute<{
            path: string;
            value: unknown;
            sealedValue: string | null;
          }>();
        expect(JSON.stringify(restored)).not.toContain('private-');
        expect(
          Object.fromEntries(
            restored.map(({ path, value, sealedValue }) => [
              path.slice('userSync.sources.'.length),
              sealedValue
                ? JSON.parse(
                    secrets.open(sealedValue, { purpose, aad: [path] }),
                  )
                : value,
            ]),
          ),
        ).toEqual(legacy);
      }
    }
  } finally {
    await db.destroy();
  }
});
