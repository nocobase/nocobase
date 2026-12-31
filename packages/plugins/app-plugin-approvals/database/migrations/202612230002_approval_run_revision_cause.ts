import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/** Why a run waits for its applicant's changes: `withdraw` or `return`. Runs returned earlier keep `null`, a return. */
const migration: MigrationDefinition = defineMigration({
  name: '202612230002_approval_run_revision_cause',
  async up({ builder }) {
    await builder.alterCollection('approvalFlowRuns', (table) => {
      table.string('revisionCause', { length: 16 });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('approvalFlowRuns', (table) => {
      table.dropField('revisionCause');
    });
  },
});
export default migration;
