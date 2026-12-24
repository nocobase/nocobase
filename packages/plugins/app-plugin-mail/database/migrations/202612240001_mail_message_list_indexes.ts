import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The mail lists and their counts name the account and leave drafts out or list only them: unread counts are answered
// from the first index alone, and the second finds the local draft that stands for a Provider's copy.
const migration: MigrationDefinition = defineMigration({
  name: '202612240001_mail_message_list_indexes',
  async up({ builder }) {
    await builder.alterCollection('mailMessages', (collection) => {
      collection.index(['accountId', 'draft', 'read', 'sortAt', 'id'], {
        name: 'mail_messages_account_draft_read_idx',
      });
      collection.index(['accountId', 'draft', 'providerDraftMessageId'], {
        name: 'mail_messages_account_draft_copy_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'mailMessages',
      'mail_messages_account_draft_copy_idx',
    );
    await builder.dropIndex(
      'mailMessages',
      'mail_messages_account_draft_read_idx',
    );
  },
});

export default migration;
