import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612090001_config_store',

  async up({ builder, query }) {
    await builder.createCollection('configEntries', (collection) => {
      collection.string('path', { length: 300, nullable: false }).primary();
      collection.json('value').nullable();
      collection.text('sealedValue').nullable();
      collection.datetime('updatedAt', { nullable: false });
      collection.string('updatedBy', { length: 300 }).nullable();
    });
    await builder.createCollection('configMeta', (collection) => {
      collection.string('id', { length: 20, nullable: false }).primary();
      collection.integer('revision', { nullable: false });
      collection.datetime('updatedAt', { nullable: false });
    });
    await query
      .insertInto('configMeta')
      .values({
        id: 'store',
        revision: 0,
        updatedAt: new Date().toISOString(),
      })
      .execute();
  },

  async down({ builder }) {
    await builder.dropCollection('configMeta');
    await builder.dropCollection('configEntries');
  },
});

export default migration;
