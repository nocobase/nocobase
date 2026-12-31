import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612180002_user_directory_indexes',
  async up({ builder }) {
    await builder.alterCollection('userInvitations', (c) => {
      c.index(['status', 'createdAt', 'id'], {
        name: 'user_inv_status_created_id',
      });
    });
    await builder.alterCollection('user', (c) => {
      c.index('departmentId', { name: 'user_department_idx' });
      c.index('isProtected', { name: 'user_protected_idx' });
      c.index('level', { name: 'user_level_idx' });
    });
  },
  async down({ builder }) {
    await builder.dropIndex('user', 'user_level_idx');
    await builder.dropIndex('user', 'user_protected_idx');
    await builder.dropIndex('user', 'user_department_idx');
    await builder.dropIndex('userInvitations', 'user_inv_status_created_id');
  },
});

export default migration;
