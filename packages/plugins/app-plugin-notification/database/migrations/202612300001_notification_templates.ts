import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612300001_notification_templates',
  async up({ builder }) {
    await builder.createCollection('notificationTemplates', (table) => {
      table.string('id', { length: 36 }).primary();
      table.string('templateId', { length: 200 }).notNull();
      table.string('channelType', { length: 64 }).notNull().defaultTo('*');
      table.string('locale', { length: 50 }).notNull();
      table.text('title').nullable();
      table.text('body').nullable();
      table.integer('revision').notNull().defaultTo(1);
      table.string('updatedBy', { length: 191 }).nullable();
      table.datetimeTz('createdAt').notNull();
      table.datetimeTz('updatedAt').notNull();
      table.unique(['templateId', 'channelType', 'locale'], {
        name: 'notification_template_unique',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('notificationTemplates');
  },
});
export default migration;
