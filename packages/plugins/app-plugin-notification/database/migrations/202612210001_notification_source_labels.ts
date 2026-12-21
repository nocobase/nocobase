import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * What people call the record a send is about, such as an order number, and its page in the application, both given
 * by the sender. The delivery log shows the label, links it to the page and searches by it, so `sourceLabel` is indexed.
 * Earlier sends keep both empty and still show their source type and reference id.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612210001_notification_source_labels',
  async up({ builder }) {
    await builder.alterCollection('notificationDispatches', (table) => {
      table.string('sourceLabel', { length: 191 }).nullable();
      table.text('sourcePath').nullable();
    });
    await builder.addIndex('notificationDispatches', {
      name: 'notification_dispatches_source_label_idx',
      fields: ['sourceLabel'],
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'notificationDispatches',
      'notification_dispatches_source_label_idx',
    );
    await builder.alterCollection('notificationDispatches', (table) => {
      table.dropField('sourcePath');
      table.dropField('sourceLabel');
    });
  },
});

export default migration;
