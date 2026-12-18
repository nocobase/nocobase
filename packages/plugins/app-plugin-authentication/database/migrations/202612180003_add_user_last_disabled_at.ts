import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/** When an account was last disabled. Enabling it again keeps the time, so reset links sent before then stay void. */
const migration: MigrationDefinition = defineMigration({
  name: '202612180003_add_user_last_disabled_at',

  async up({ builder }) {
    await builder.alterCollection('user', (collection) => {
      collection.datetime('lastDisabledAt').nullable();
    });
  },

  async down({ builder }) {
    await builder.alterCollection('user', (collection) => {
      collection.dropField('lastDisabledAt');
    });
  },
});

export default migration;
