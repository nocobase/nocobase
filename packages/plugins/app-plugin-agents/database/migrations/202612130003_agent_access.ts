import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Freeze identifiers independently of the live catalog. Only a role's old read grant also opened a page.
const name = '202612130003_agent_access';
const journal = 'agAuthorizationJournal';
const pages = {
  agents: 'agents',
  services: 'models',
  runners: 'runtimes',
  skills: 'skills',
  prices: 'usage',
};
const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  mappings: [
    ...Object.entries(pages).flatMap(([item, page]) =>
      ['read', 'manage'].map((action) => {
        const id = 'agents.' + item;
        return {
          from: { type: 'settings', id, action },
          to: [
            { type: 'resource', id, action },
            ...(action === 'read'
              ? [{ type: 'page', id: 'settings.' + page, action: 'access' }]
              : []),
          ],
        };
      }),
    ),
    ...['edit.related', 'edit.all'].map((action) => ({
      from: { type: 'agents', id: 'agents.agents', action },
      to: [{ type: 'resource', id: 'agents.workspace', action }],
    })),
  ],
  humanOnly: ['agents', 'services', 'runners', 'prices'].map((item) => ({
    type: 'resource',
    id: 'agents.' + item,
    action: 'manage',
  })),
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
