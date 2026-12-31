import { defineMigration, type MigrationDefinition } from '@nocobase/db';
const migration: MigrationDefinition = defineMigration({
  name: '202612180001_department_directory',
  async up({ builder }) {
    await builder.createCollection('departments', (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('name', { length: 100 }).notNull();
      t.string('parentId', { length: 64 }).nullable();
      t.integer('sort').notNull();
      t.datetimeTz('deletedAt', { nullable: true });
      t.string('deletedById', { length: 64 }).nullable();
      t.string('recordsDisposition', { length: 16 }).nullable();
      t.string('recordsTransferredToId', { length: 64 }).nullable();
      t.datetimeTz('createdAt', { nullable: false });
      t.datetimeTz('updatedAt', { nullable: false });
      t.index('parentId', { name: 'idx_departments_parent' });
    });
    await builder.createCollection('departmentJobTitles', (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('name', { length: 50 }).notNull();
      t.boolean('enabled').notNull().defaultTo(true);
      t.datetimeTz('createdAt', { nullable: false });
      t.datetimeTz('updatedAt', { nullable: false });
      t.unique('name', { name: 'uq_department_job_titles_name' });
    });
    await builder.createCollection('departmentAssignments', (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('userId', { length: 64 }).notNull();
      t.string('departmentId', { length: 64 }).notNull();
      t.string('jobTitleId', { length: 64 }).nullable();
      t.boolean('isPrimary').notNull().defaultTo(false);
      t.boolean('isLeader').notNull().defaultTo(false);
      t.datetimeTz('startedAt', { nullable: false });
      t.datetimeTz('endedAt', { nullable: true });
      t.datetimeTz('createdAt', { nullable: false });
      t.datetimeTz('updatedAt', { nullable: false });
      for (const key of ['userId', 'departmentId', 'isLeader'])
        t.index([key, 'endedAt'], {
          name: 'idx_department_assignments_' + key,
        });
      t.index('jobTitleId', { name: 'idx_department_assignments_job_title' });
    });
    await builder.createCollection('departmentScopeEntries', (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('ancestorId', { length: 64 }).notNull();
      t.string('departmentId', { length: 64 }).notNull();
      t.string('mode', { length: 8 }).notNull();
      t.unique(['ancestorId', 'departmentId'], {
        name: 'uq_department_scope_entries_pair',
      });
      t.index(['ancestorId', 'mode', 'departmentId'], {
        name: 'idx_department_scope_entries_lookup',
      });
      t.index('departmentId', {
        name: 'idx_department_scope_entries_department',
      });
    });
  },
  async down({ builder }) {
    for (const name of [
      'departmentScopeEntries',
      'departmentAssignments',
      'departmentJobTitles',
      'departments',
    ])
      await builder.dropCollection(name);
  },
});
export default migration;
