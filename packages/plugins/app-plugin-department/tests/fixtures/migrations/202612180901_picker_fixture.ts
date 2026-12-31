import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Only the columns used by the query side, pending the full directory.
const tables = {
  departments: ['id', 'name', 'parentId', 'sort', 'deletedAt'],
  departmentAssignments: [
    'id',
    'userId',
    'departmentId',
    'jobTitleId',
    'endedAt',
  ],
  departmentScopeEntries: ['id', 'departmentId', 'ancestorId', 'mode'],
  departmentJobTitles: ['id', 'name'],
};
const migration: MigrationDefinition = defineMigration({
  name: '202612180901_picker_fixture',
  async up({ builder }) {
    for (const [name, fields] of Object.entries(tables)) {
      await builder.createCollection(name, (t) => {
        for (const field of fields) {
          if (field === 'id') t.string(field).primary();
          else if (field === 'sort') t.integer(field);
          else t.string(field).nullable();
        }
        if (name === 'departmentAssignments') {
          t.boolean('isPrimary');
          t.boolean('isLeader');
        }
      });
    }
  },
  async down({ builder }) {
    for (const name of Object.keys(tables).reverse())
      await builder.dropCollection(name);
  },
});
export default migration;
