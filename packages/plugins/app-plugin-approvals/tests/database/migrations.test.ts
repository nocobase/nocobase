import { fileURLToPath } from 'node:url';

import { validateMigrations } from '@nocobase/db';
import { describeMigration } from '@nocobase/app-testing/server';
import { describe, expect, it, vi } from 'vitest';

import { COLLECTIONS } from '../../shared/names.js';

const migrationsDirectory = fileURLToPath(
  new URL('../../database/migrations', import.meta.url),
);

if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle') {
  vi.setConfig({ testTimeout: 180_000 });
}

const migrations = [
  {
    packageName: '@nocobase/app-plugin-approvals',
    directory: migrationsDirectory,
  },
];

describe('@nocobase/app-plugin-approvals migrations', () => {
  it('loads its consolidated community migration', async () => {
    const loaded = await validateMigrations(migrationsDirectory);
    expect(loaded.map((migration) => migration.name)).toEqual([
      '202612170001_approvals_create_collections',
      '202612200001_approval_version_hooks',
    ]);
  });
});
describeMigration('202612170001_approvals_create_collections', {
  sources: migrations,
  up: async ({ connection, expectCollection }) => {
    // data.coexist: legacy approval and task-center collections live outside this namespace.
    for (const { name } of (await connection.collections.list()).items) {
      if (!name.startsWith('_')) expect(name).toMatch(/^approvalFlow/);
    }
    for (const table of Object.values(COLLECTIONS)) {
      await expectCollection(table).toExist();
    }
    const versions = expectCollection(COLLECTIONS.versions);
    await versions.toHaveField('needsPeople');
    await versions.toHaveField('ext');
    await versions.not.toHaveField('uiBundle');
    await versions.not.toHaveField('uiBuildError');
    const tasks = expectCollection(COLLECTIONS.tasks);
    await tasks.toHaveField('ext');
    await tasks.toHaveField('workStartedAt');
    await tasks.toHaveField('completionMode');
    await expectCollection(COLLECTIONS.events).toHaveField('automated');
    await tasks.not.toHaveField('delegationId');
    await tasks.not.toHaveField('delegatorId');
    const effects = expectCollection(COLLECTIONS.effectRuns);
    await effects.toHaveField('payload');
    await effects.not.toHaveField('receiptCleanedAt');
  },
});

describeMigration('202612200001_approval_version_hooks', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.versions).toHaveField('compiledHooks');
  },
  down: async ({ expectCollection }) => {
    await expectCollection(COLLECTIONS.versions).not.toHaveField(
      'compiledHooks',
    );
    await expectCollection(COLLECTIONS.versions).toHaveField('files');
  },
});
