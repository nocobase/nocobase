import { randomUUID } from 'node:crypto';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612130001_organization_create_revision',
  async up({ builder, query }) {
    await builder.createCollection('organizationRevision', (table) => {
      table.integer('id').primary();
      table.string('revision', { length: 36 }).notNull();
    });
    await query
      .insertInto('organizationRevision')
      .values({ id: 1, revision: randomUUID() })
      .execute();
  },
  async down({ builder }) {
    await builder.dropCollection('organizationRevision');
  },
});

export default migration;
