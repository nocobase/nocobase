import { defineMigration, type MigrationDefinition } from '@nocobase/db';
import { defineAuthorizationMigrationV1 } from '../../server/migration-v1.js';

// Frozen identifiers. This must keep working when the live role administration declaration changes.
const name = '202612140001_authorization_role_grants';
const journal = 'authorizationRoleGrantJournal';
const actions = new Map(
  Object.entries({
    read: 'view',
    create: 'create',
    update: 'edit',
    delete: 'delete',
    assign: 'assign',
  }),
);
const resource = { type: 'resource', id: 'authorization.roles' };
// Reading permission sets also opened the Roles page.
const page = { type: 'page', id: 'settings.roles', action: 'access' };

const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  // A role merely named `system-key-*` is a role: only a key that exists loses what keys may not hold.
  exactSystemKeys: true,
  mappings: [...actions].map(([old, action]) => ({
    from: {
      type: 'settings',
      id: 'authorization.permission-sets',
      action: old,
    },
    to: [{ ...resource, action }, ...(old === 'read' ? [page] : [])],
  })),
  // Role administration was never meant for credentials or agents.
  humanOnly: [...actions.values()].map((action) => ({ ...resource, action })),
});

const migration: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    const { builder } = context;
    if (!(await builder.hasCollection(journal))) {
      await builder.createCollection(journal, (c) => {
        c.string('key', { length: 128 }).primary().notNull();
        c.json('value').notNull();
        c.datetime('updatedAt').notNull();
      });
    }
    await grants.up(context);
  },
  async down(context) {
    await grants.down!(context);
    await context.builder.dropCollection(journal);
  },
});
export default migration;
