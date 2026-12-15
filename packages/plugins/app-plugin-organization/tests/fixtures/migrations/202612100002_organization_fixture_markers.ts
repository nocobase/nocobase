import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100002_organization_fixture_markers',
  async up({ builder }) {
    await builder.createCollection('organizationFixtureMarkers', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('label', { length: 100 }).notNull();
      table.string('departmentId', { length: 36 }).nullable();
      table.string('positionId', { length: 36 }).nullable();
      table.foreignKey('departmentId', {
        name: 'org_fixture_department_fk',
        references: { collection: 'organizationDepartments', fields: ['id'] },
      });
      table.foreignKey('positionId', {
        name: 'org_fixture_position_fk',
        references: { collection: 'organizationPositions', fields: ['id'] },
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('organizationFixtureMarkers');
  },
});
