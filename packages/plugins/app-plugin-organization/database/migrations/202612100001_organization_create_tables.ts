import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612100001_organization_create_tables',
  async up({ builder }) {
    await builder.createCollection('organizationDepartments', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('name', { length: 100 }).notNull();
      table.string('parentId', { length: 36 }).nullable();
      table.integer('sort').notNull().defaultTo(0);
      table.string('status', { length: 16 }).notNull().defaultTo('active');
      table.datetimeTz('createdAt', { nullable: false });
      table.datetimeTz('updatedAt', { nullable: false });
      table.index('parentId', { name: 'org_departments_parent_idx' });
      table.foreignKey('parentId', {
        name: 'org_departments_parent_fk',
        references: { collection: 'organizationDepartments', fields: ['id'] },
      });
    });
    await builder.createCollection('organizationPositions', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('departmentId', { length: 36 }).notNull();
      table.string('name', { length: 100 }).notNull();
      table.boolean('isHead').notNull().defaultTo(false);
      table.boolean('isDefault').notNull().defaultTo(false);
      table.integer('sort').notNull().defaultTo(0);
      table.string('status', { length: 16 }).notNull().defaultTo('active');
      table.datetimeTz('createdAt', { nullable: false });
      table.datetimeTz('updatedAt', { nullable: false });
      table.index('departmentId', { name: 'org_positions_department_idx' });
      table.foreignKey('departmentId', {
        name: 'org_positions_department_fk',
        references: { collection: 'organizationDepartments', fields: ['id'] },
      });
    });
    await builder.createCollection('organizationAssignments', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('userId', { length: 64 }).notNull();
      table.string('positionId', { length: 36 }).notNull();
      table.boolean('isPrimary').notNull().defaultTo(false);
      table.date('startDate', { nullable: false });
      table.date('endDate', { nullable: true });
      table.string('status', { length: 16 }).notNull().defaultTo('active');
      table.datetimeTz('createdAt', { nullable: false });
      table.datetimeTz('updatedAt', { nullable: false });
      table.index('userId', { name: 'org_assignments_user_idx' });
      table.index('positionId', { name: 'org_assignments_position_idx' });
      table.index(['status', 'positionId'], {
        name: 'org_assignments_active_idx',
      });
      table.foreignKey('userId', {
        name: 'org_assignments_user_fk',
        references: { collection: 'user', fields: ['id'] },
      });
      table.foreignKey('positionId', {
        name: 'org_assignments_position_fk',
        references: { collection: 'organizationPositions', fields: ['id'] },
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('organizationAssignments');
    await builder.dropCollection('organizationPositions');
    await builder.dropCollection('organizationDepartments');
  },
});

export default migration;
