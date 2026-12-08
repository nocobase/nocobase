import { defineMigration } from '@nocobase/db';

/**
 * The standard page patterns' fields: a due date and a description on each project, the export tasks a project's
 * detail starts and lists, and the module's settings, one row edited card by card. A new migration, so an application
 * that already applied the earlier ones gains them; existing projects have neither a due date nor a description.
 */
export default defineMigration({
  name: '202612080002_add_skill_project_details',
  async up({ builder }) {
    await builder.alterCollection('skillProjects', (collection) => {
      // A calendar date as 'yyyy-MM-dd', so no time zone moves it to another day.
      collection.string('dueDate', { length: 10 }).nullable();
      collection.text('description').nullable();
    });
    await builder.createCollection('skillProjectExports', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('projectId', { length: 64 }).notNull();
      collection.string('status', { length: 16 }).notNull();
      collection.integer('processed').notNull().defaultTo(0);
      collection.integer('total').nullable();
      collection.string('fileName', { length: 200 }).nullable();
      collection.text('content').nullable();
      collection.string('createdAt', { length: 30 }).notNull();
      collection.index('projectId');
    });
    await builder.createCollection('skillProjectSettings', (collection) => {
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
    await builder.dropCollection('skillProjectSettings');
    await builder.dropCollection('skillProjectExports');
    await builder.alterCollection('skillProjects', (collection) => {
      collection.dropField('description');
      collection.dropField('dueDate');
    });
  },
});
