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
