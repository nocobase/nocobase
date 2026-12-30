import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612300002_mail_submission_draft',
  async up({ builder }) {
    await builder.alterCollection('mailSubmissions', (c) => {
      c.uuid('draftMessageId').nullable();
      c.index(['draftMessageId', 'status'], {
        name: 'mail_submissions_draft_status_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'mailSubmissions',
      'mail_submissions_draft_status_idx',
    );
    await builder.alterCollection('mailSubmissions', (c) => {
      c.dropField('draftMessageId');
    });
  },
});
export default migration;
