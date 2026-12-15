import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612100003_organization_create_write_lock',
  async up({ builder, query }) {
    await builder.createCollection('organizationWriteLock', (table) => {
      table.integer('id').primary();
    });
    await query.insertInto('organizationWriteLock').values({ id: 1 }).execute();
  },
  async down({ builder }) {
    await builder.dropCollection('organizationWriteLock');
  },
});

export default migration;
