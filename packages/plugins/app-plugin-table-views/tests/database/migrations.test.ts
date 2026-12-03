import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { validateMigrations, validateSeeds } from '@nocobase/db';
import { describeMigration } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

const migrationsDirectory = fileURLToPath(
  new URL('../../database/migrations', import.meta.url),
);
const seedsDirectory = fileURLToPath(
  new URL('../../database/seeds', import.meta.url),
);
const migrations = [
  {
    packageName: '@nocobase/app-plugin-table-views',
    directory: migrationsDirectory,
  },
];

describe('@nocobase/app-plugin-table-views', () => {
  it('loads its migrations and seeds', async () => {
    await expect(
      validateMigrations(migrationsDirectory),
    ).resolves.toBeInstanceOf(Array);
    await expect(validateSeeds(seedsDirectory)).resolves.toBeInstanceOf(Array);
  });
});

// Runs once the example migration is enabled, on SQLite by default and on the dialect NOCOBASE_TEST_DB_DIALECT names
// otherwise. Every migration gets a test of this shape: it applies, rolls back and reapplies the migration and checks
// that the schema matches its metadata after each step.
if (
  existsSync(
    fileURLToPath(
      new URL(
        '../../database/migrations/202612030001_table_views_create_records.ts',
        import.meta.url,
      ),
    ),
  )
) {
  describeMigration('202612030001_table_views_create_records', {
    sources: migrations,
    up: async ({ expectCollection }) => {
      await expectCollection('appPluginTableViewsRecords').toHaveField('name', {
        type: 'string',
        nullable: false,
        length: 255,
      });
    },
    down: async ({ expectCollection }) => {
      await expectCollection('appPluginTableViewsRecords').not.toExist();
    },
  });
}
