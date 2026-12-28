import { defineMigration, type MigrationDefinition } from '@nocobase/db';
const migration: MigrationDefinition = defineMigration({
  name: '202612280001_department_directory_state',
  async up({ builder, query }) {
    await builder.createCollection('departmentDirectoryState', (t) => {
      t.string('id', { length: 64 }).primary();
      t.bigInt('revision').notNull().defaultTo(0);
    });
    await query
      .insertInto('departmentDirectoryState')
      .values({ id: 'directory', revision: 0 })
      .execute();
  },
  async down({ builder }) {
    await builder.dropCollection('departmentDirectoryState');
  },
});
export default migration;
