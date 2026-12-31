import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612200001_approval_version_hooks',
  async up({ builder }) {
    await builder.alterCollection('approvalFlowVersions', (table) => {
      table.text('compiledHooks');
    });
  },
  async down({ builder }) {
    await builder.alterCollection('approvalFlowVersions', (table) => {
      table.dropField('compiledHooks');
    });
  },
});
export default migration;
