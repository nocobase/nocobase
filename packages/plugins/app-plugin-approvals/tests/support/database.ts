// A real database (SQLite by default, the dialect NOCOBASE_TEST_DB_DIALECT names otherwise) with the plugin's
// migrations, a lifecycle runtime with the documents' lifecycle and the business records on it, without an
// application.
import { fileURLToPath } from 'node:url';

import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import {
  createRepositoryLifecycleStore,
  LifecycleRuntime,
} from '@nocobase/lifecycle';

import {
  documentLifecycle,
  type ApprovalLifecycleHooks,
} from '../../server/documents/lifecycle.js';
import { COLLECTIONS } from '../../shared/names.js';

export const migrationSources = [
  {
    packageName: '@nocobase/app-plugin-approvals',
    directory: fileURLToPath(
      new URL('../../database/migrations', import.meta.url),
    ),
  },
];

export interface DatabaseHarness {
  readonly testDatabase: TestDatabase;
  readonly runtime: LifecycleRuntime;
  destroy(): Promise<void>;
}

export async function createDatabaseHarness(
  options: {
    readonly hooks?: () => ApprovalLifecycleHooks;
    readonly testDatabase?: TestDatabase;
    readonly migrations?: typeof migrationSources;
    readonly clock?: (() => Date) | undefined;
  } = {},
): Promise<DatabaseHarness> {
  const testDatabase = options.testDatabase ?? (await createTestDatabase());
  await testDatabase.migrate([
    ...migrationSources,
    ...(options.migrations ?? []),
  ]);
  const runtime = new LifecycleRuntime({
    ...(options.clock ? { clock: options.clock } : {}),
    store: createRepositoryLifecycleStore(testDatabase.database, {
      collections: {
        transitions: COLLECTIONS.transitions,
        effectRuns: COLLECTIONS.effectRuns,
      },
    }),
  });
  runtime.register(documentLifecycle(options.hooks));
  return {
    testDatabase,
    runtime,
    destroy: () => testDatabase.destroy(),
  };
}
