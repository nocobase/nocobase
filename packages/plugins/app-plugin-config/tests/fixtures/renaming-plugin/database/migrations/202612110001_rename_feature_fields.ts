import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '../../../../../server/index.js';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A plugin imports the helpers from @nocobase/app-plugin-config/server; this fixture sits inside that package.
const migration: MigrationDefinition = defineMigration({
  name: '202612110001_rename_feature_fields',

  async up(context) {
    // A sealed value is sealed again for its new path.
    await renameConfigStoreEntry(context, 'feature.oldKey', 'feature.key');
    // The new path already holds a value, which is kept; the old one is then dropped.
    if (
      (await renameConfigStoreEntry(
        context,
        'feature.oldLabel',
        'feature.label',
      )) === 'skipped'
    )
      await removeConfigStoreEntry(context, 'feature.oldLabel');
    await renameConfigStoreEntry(context, 'feature.oldLevel', 'feature.level');
  },

  async down(context) {
    await renameConfigStoreEntry(context, 'feature.key', 'feature.oldKey');
    await renameConfigStoreEntry(context, 'feature.level', 'feature.oldLevel');
  },
});

export default migration;
