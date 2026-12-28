import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * Demonstrates config-store migration helpers with zero custom plugin tables:
 * 1. Renaming a writable key (`example.limit` -> `example.pageSize`), removing the legacy key if the target exists.
 * 2. Seeding an initial value without overwriting values already saved in the configuration store.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',

  async up(context) {
    const renamed = await renameConfigStoreEntry(
      context,
      'example.limit',
      'example.pageSize',
    );
    if (renamed === 'skipped') {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    await seedConfigStoreEntries(context, [
      { path: 'example.enabled', value: true },
    ]);
  },

  async down(context) {
    await renameConfigStoreEntry(context, 'example.pageSize', 'example.limit');
  },
});

export default migration;
