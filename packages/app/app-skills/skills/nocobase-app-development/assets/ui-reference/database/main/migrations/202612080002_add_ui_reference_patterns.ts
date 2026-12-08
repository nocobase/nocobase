import { defineMigration } from '@nocobase/db';

/**
 * The tables behind the second set of UI reference pages, all around the same projects: a project's budget lines
 * (the master–detail page), its tasks (the relation picker, the queue and the overview), and each person's unfinished
 * project wizard (the step-by-step page with a draft).
 */
export default defineMigration({
  name: '202612080002_add_ui_reference_patterns',
  async up({ builder }) {
    await builder.createCollection('uiReferenceBudgetLines', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.integer('position').notNull();
      collection.string('item', { length: 200 }).notNull();
      collection.decimal('quantity', { precision: 12, scale: 2 }).notNull();
      collection.decimal('unitPrice', { precision: 12, scale: 2 }).notNull();
      collection.index('projectId');
    });
    await builder.createCollection('uiReferenceTasks', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.string('title', { length: 200 }).notNull();
      collection.string('status', { length: 16 }).notNull().defaultTo('open');
      collection.string('assignee', { length: 100 }).nullable();
      // A calendar date as 'yyyy-MM-dd', so no time zone moves it to another day.
      collection.string('dueDate', { length: 10 }).nullable();
      collection.text('notes').nullable();
      collection.string('updatedAt', { length: 30 }).notNull();
      collection.index('projectId');
      collection.index('status');
    });
    await builder.createCollection('uiReferenceDrafts', (collection) => {
      // One unfinished wizard per person: the user's id is the key.
      collection.string('userId', { length: 64 }).primary().notNull();
      collection.integer('step').notNull().defaultTo(0);
      collection.text('values').notNull();
      collection.string('updatedAt', { length: 30 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('uiReferenceDrafts');
    await builder.dropCollection('uiReferenceTasks');
    await builder.dropCollection('uiReferenceBudgetLines');
  },
});
