import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const name = '202612230001_approval_settings_page_access';
const journal = 'approvalFlowAuthorizationJournal';

// Approval management opened with either view action. It now needs its own page grant, which roles that could open it
// receive next to the grants they keep. API keys and agents never hold pages, so theirs stay as they are.
const page = { type: 'page', id: 'settings.approvals', action: 'access' };
const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  exactSystemKeys: true,
  mappings: ['resource', 'approvalFlows'].flatMap((type) =>
    [
      { type, id: 'approvalFlows.flows', action: 'view' },
      { type, id: 'approvalFlows.documents', action: 'view' },
      { type, id: 'approvalFlows.documents', action: 'handover' },
    ].map((from) => ({ from, to: [from, page] })),
  ),
});

const migration: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    if (!(await context.builder.hasCollection(journal))) {
      await context.builder.createCollection(journal, (c) => {
        c.string('key', { length: 128 }).primary().notNull();
        c.json('value').notNull();
        c.datetime('updatedAt').notNull();
      });
    }
    await grants.up(context);
  },
  async down(context) {
    await grants.down!(context);
    await context.builder.dropCollection(journal);
  },
});
export default migration;
