import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Managed by the organization's directory, never accepted by profile or account forms.
const migration: MigrationDefinition = defineMigration({
  name: '202612130003_user_record_scopes',
  async up({ builder }) {
    await builder.alterCollection('user', (c) => {
      c.string('departmentId', { length: 128 }).nullable();
      c.boolean('isProtected').notNull().defaultTo(false);
      c.string('level', { length: 64 }).notNull().defaultTo('member');
    });
  },
  async down({ builder }) {
    await builder.alterCollection('user', (c) => {
      c.dropField('level');
      c.dropField('isProtected');
      c.dropField('departmentId');
    });
  },
});
export default migration;
