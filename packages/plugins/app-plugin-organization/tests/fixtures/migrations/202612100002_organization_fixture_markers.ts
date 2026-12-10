import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100002_organization_fixture_markers',
  async up({ builder }) {
    await builder.createCollection('organizationFixtureMarkers', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('label', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('organizationFixtureMarkers');
  },
});
