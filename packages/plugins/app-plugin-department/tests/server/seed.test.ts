import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { departmentScopeServiceToken } from '../../server/tokens.js';
import { mutate } from '../../server/directory.js';
import { remove } from '../../server/removal.js';
import { version } from '../../server/storage.js';
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { writeFile } from 'node:fs/promises';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';
import { departmentServer } from './app.js';
import { seedDirectory } from './seed.js';
import { directory, list } from '../../server/reads.js';

// Each transfer consumes the same seeded source department.
const test = createAppTest({ createServer: departmentServer(), scope: 'test' });
test('opens a seeded directory with unique headcounts and ordered primary assignments', async ({
  testApp,
}) => {
  const manifest = await seedDirectory(
    testApp,
    process.env.APP_TEST_DATA === 'perf' ? 'perf' : 'quality',
  );
  if (process.env.DEPARTMENT_TEST_MANIFEST)
    await writeFile(
      process.env.DEPARTMENT_TEST_MANIFEST,
      JSON.stringify(manifest),
    );
  expect(await directory(testApp.connection)).toMatchObject({
    data: { totals: { assigned: manifest.mode === 'perf' ? 20000 : 6 } },
  });
  expect(
    await list(
      testApp.connection,
      { userId: 'person-0', page: 1, pageSize: 10 },
      false,
    ),
  ).toMatchObject({
    data: [{ assignments: [{ id: 'assignment-0' }, { id: 'extra-0' }] }],
  });
});

const migrations = {
  packageName: '@nocobase/app-plugin-department',
  directory: path.resolve(import.meta.dirname, '../../database/migrations'),
};
describeMigration('202612180001_department_directory', {
  sources: [migrations],
  up: async ({ connection }) => {
    for (const table of [
      'departments',
      'departmentJobTitles',
      'departmentAssignments',
      'departmentScopeEntries',
    ])
      expect(await connection.query.selectFrom(table).exists()).toBe(false);
  },
});

describeMigration('202612280001_department_directory_state', {
  sources: [migrations],
  up: async ({ connection, expectCollection }) => {
    const state = expectCollection('departmentDirectoryState');
    await state.toHaveField('id', {
      type: 'string',
      nullable: false,
      length: 64,
    });
    await state.toHaveField('revision', { type: 'bigInt', nullable: false });
    const rows = await connection
      .repository('departmentDirectoryState')
      .findMany();
    expect(rows.map((r) => [r.id, Number(r.revision)])).toEqual([
      ['directory', 0],
    ]);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('departmentDirectoryState').not.toExist();
  },
});

for (const recipient of ['dept-1', 'dept-3']) {
  test(
    'refreshes the receiving path only after a record transfer to ' +
      recipient +
      ' commits',
    async ({ testApp }) => {
      await seedDirectory(testApp, 'quality');
      const { container } = testApp.application;
      const scopes = container.resolve(departmentScopeServiceToken);
      const visible = async () =>
        (await scopes.visibleDepartmentIds('person-1', 'mineAndBelow'))
          .slice()
          .sort();
      const notified: string[] = [];
      const release = container
        .resolve(authorizationToken)
        .onGrantsChanged((subject) => {
          notified.push(subject.id);
        });
      const transfer = (rollback: boolean) =>
        testApp.connection.transaction(async (connection) => {
          await mutate(
            container,
            'person-0',
            async (plan) => {
              const rows = plan.rows.filter(
                (row) => row.departmentId === 'dept-2',
              );
              remove(plan, 'dept-2', {
                members: {
                  expected: { count: rows.length, version: version(rows) },
                  default: { departmentId: 'dept-1' },
                  groups: [],
                },
                records: { mode: 'transfer', departmentId: recipient },
              });
            },
            { connection, users: [], department: 'dept-2' },
          );
          expect(notified).toEqual([]);
          if (rollback) throw new Error('rollback transfer');
        });
      try {
        await expect(transfer(true)).rejects.toThrow('rollback transfer');
        expect(notified).toEqual([]);
        expect(await visible()).toEqual(['dept-1', 'dept-3']);
        await transfer(false);
        expect(await visible()).toEqual(['dept-1', 'dept-2', 'dept-3']);
        expect(notified.sort()).toEqual([
          'person-0',
          'person-1',
          'person-2',
          ...(recipient === 'dept-3' ? ['person-3'] : []),
          'person-4',
          'person-5',
        ]);
      } finally {
        release();
      }
    },
  );
}
