import { defineMigration } from '@nocobase/db';

/**
 * The tables behind the second set of UI reference pages, all around the same projects: a project's budget lines
 * (the master–detail page), its status history (the status flow), its uploaded files (the file components), its tasks
 * with their linked projects (the relation pickers, the queue and the overview), each person's unfinished project
 * wizard (the step-by-step page with a draft), and the settings' default owner (the setup hint).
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
    await builder.createCollection('uiReferenceStatusChanges', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      // Null for the first entry, when the project was created.
      collection.string('fromStatus', { length: 16 }).nullable();
      collection.string('toStatus', { length: 16 }).notNull();
      collection.string('transition', { length: 32 }).notNull();
      collection.string('actorName', { length: 255 }).notNull();
      collection.string('createdAt', { length: 30 }).notNull();
      collection.index('projectId');
    });
    // A file collection: the standard file columns, and a nullable owner, since a file is uploaded before the form
    // that links it is saved.
    await builder.createCollection('uiReferenceProjectFiles', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.text('key').notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();
      collection.string('projectId', { length: 64 }).nullable();
      collection.index('projectId');
    });
    await builder.createCollection('uiReferenceTasks', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.string('title', { length: 200 }).notNull();
      collection.string('status', { length: 16 }).notNull().defaultTo('open');
      // The assigned person: their user id, and their name as it was when assigned.
      collection.string('assigneeId', { length: 64 }).nullable();
      collection.string('assignee', { length: 255 }).nullable();
      // A calendar date as 'yyyy-MM-dd', so no time zone moves it to another day.
      collection.string('dueDate', { length: 10 }).nullable();
      collection.text('notes').nullable();
      collection.string('updatedAt', { length: 30 }).notNull();
      collection.index('projectId');
      collection.index('status');
    });
    // The other projects a task also affects: a many-to-many link chosen with the multiple relation picker.
    await builder.createCollection('uiReferenceTaskLinks', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('taskId', { length: 64 }).notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.index('taskId');
      collection.index('projectId');
    });
    await builder.createCollection('uiReferenceDrafts', (collection) => {
      // One unfinished wizard per person: the user's id is the key.
      collection.string('userId', { length: 64 }).primary().notNull();
      collection.integer('step').notNull().defaultTo(0);
      collection.text('values').notNull();
      collection.string('updatedAt', { length: 30 }).notNull();
    });
    // Unset until someone saves it, so the list can point to the settings page meanwhile.
    await builder.alterCollection('uiReferenceSettings', (collection) => {
      collection.string('defaultOwner', { length: 100 }).nullable();
    });
  },
  async down({ builder }) {
    await builder.alterCollection('uiReferenceSettings', (collection) => {
      collection.dropField('defaultOwner');
    });
    await builder.dropCollection('uiReferenceDrafts');
    await builder.dropCollection('uiReferenceTaskLinks');
    await builder.dropCollection('uiReferenceTasks');
    await builder.dropCollection('uiReferenceProjectFiles');
    await builder.dropCollection('uiReferenceStatusChanges');
    await builder.dropCollection('uiReferenceBudgetLines');
  },
});
