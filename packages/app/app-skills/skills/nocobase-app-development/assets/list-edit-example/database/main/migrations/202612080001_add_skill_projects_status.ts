import { defineMigration } from '@nocobase/db';

/**
 * A project's status, an enumerated value the list filters on and shows as a StatusBadge. A separate migration, so an
 * application that already applied the create migration gains the column; existing projects start at `planning`.
 */
export default defineMigration({
  name: '202612080001_add_skill_projects_status',
  async up({ builder }) {
    await builder.alterCollection('skillProjects', (collection) => {
      collection.string('status', { length: 16 }).notNull().defaultTo('planning');
    });
  },
  async down({ builder }) {
    await builder.alterCollection('skillProjects', (collection) => {
      collection.dropField('status');
    });
  },
});
