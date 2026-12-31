import { defineMigration } from '@nocobase/db';

/**
 * The UI reference's one business-neutral model: projects with the fields most pages show (name, status, owner,
 * date, amount, long text), their attached files, the export tasks a project's page starts, and the module settings.
 */
export default defineMigration({
  name: '202612080001_create_ui_reference',
  async up({ builder }) {
    await builder.createCollection('uiReferenceProjects', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('name', { length: 100 }).notNull();
      collection.string('status', { length: 16 }).notNull().defaultTo('planning');
      collection.string('owner', { length: 100 }).nullable();
      // A calendar date as 'yyyy-MM-dd', so no time zone moves it to another day.
      collection.string('dueDate', { length: 10 }).nullable();
      collection.decimal('amount', { precision: 12, scale: 2 }).nullable();
      collection.text('description').nullable();
      collection.index('status');
    });
    await builder.createCollection('uiReferenceAttachments', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.string('name', { length: 200 }).notNull();
      collection.integer('size').notNull();
      collection.text('content').notNull();
      collection.string('createdAt', { length: 30 }).notNull();
      collection.index('projectId');
    });
    await builder.createCollection('uiReferenceExports', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.string('status', { length: 16 }).notNull();
      collection.integer('processed').notNull().defaultTo(0);
      collection.integer('total').nullable();
      collection.string('createdAt', { length: 30 }).notNull();
      collection.index('projectId');
    });
    await builder.createCollection('uiReferenceSettings', (collection) => {
      collection.string('id', { length: 16 }).primary().notNull();
      collection
        .string('defaultStatus', { length: 16 })
        .notNull()
        .defaultTo('planning');
      collection
        .string('exportPrefix', { length: 40 })
        .notNull()
        .defaultTo('project');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('uiReferenceSettings');
    await builder.dropCollection('uiReferenceExports');
    await builder.dropCollection('uiReferenceAttachments');
    await builder.dropCollection('uiReferenceProjects');
  },
});
