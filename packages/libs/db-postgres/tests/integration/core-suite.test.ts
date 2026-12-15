import {
  installDatabaseIntegrationAdapter,
  loadDatabaseIntegrationTests,
} from '@nocobase/db-testkit';
import { postgresDialectIntegrationAdapter } from './legacy-adapter.js';

declare global {
  interface ImportMeta {
    glob(
      pattern: string,
      options?: { eager?: boolean },
    ): Record<string, () => Promise<unknown>>;
  }
}

installDatabaseIntegrationAdapter(postgresDialectIntegrationAdapter);
await import('./reset-managed-schema.test.js');
await import('./test-provisioner.test.js');
await import('./metadata-cache-table-name.test.js');
await import('./conditional-update.test.js');
await import('./inherited-update.test.js');
await import('./inspection-queries.test.js');
await import('./enum-index.test.js');
await import('./primary-relation-index.test.js');
await import('./transaction-collection-cache.test.js');
process.chdir(new URL('../../../db-testkit/', import.meta.url).pathname);

const loadTests = import.meta.glob(
  '../../../db-testkit/tests/integration/**/*.test.ts',
  {
    eager: false,
  },
);

await loadDatabaseIntegrationTests(loadTests);
