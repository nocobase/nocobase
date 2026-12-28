import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612280001_notification_in_app_inbox_index',
  async up({ builder }) {
    await builder.alterCollection('notificationInAppItems', (table) => {
      table.index(['userId', 'createdAt', 'id'], {
        name: 'notification_in_app_inbox_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'notificationInAppItems',
      'notification_in_app_inbox_idx',
    );
  },
});
export default migration;
