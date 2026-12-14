import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const name = '202612130002_mail_grants';
const journal = 'mailAuthorizationJournal';
const workspace = { type: 'page', id: 'mail.workspace', action: 'access' };
const manage = { type: 'resource', id: 'mail.admin', action: 'manage' };

// Only the former read grants opened Team mail and Mail settings.
const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  mappings: [
    {
      from: workspace,
      to: [
        workspace,
        { type: 'resource', id: 'mail.workspace', action: 'use' },
        { type: 'resource', id: 'mail.workspace', action: 'send' },
      ],
    },
    {
      from: { type: 'mail', id: 'mail.management', action: 'view' },
      to: [
        { type: 'page', id: 'mail.team', action: 'access' },
        { type: 'resource', id: 'mail.team', action: 'view' },
      ],
    },
    {
      from: { type: 'mail', id: 'mail.management', action: 'process' },
      to: [{ type: 'resource', id: 'mail.team', action: 'process' }],
    },
    {
      from: { type: 'settings', id: 'mail.admin', action: 'read' },
      to: [
        { type: 'page', id: 'settings.mail', action: 'access' },
        { type: 'resource', id: 'mail.admin', action: 'read' },
      ],
    },
    {
      from: { type: 'settings', id: 'mail.admin', action: 'manage' },
      to: [manage],
    },
  ],
  humanOnly: [manage],
});

const migration: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    if (!(await context.builder.hasCollection(journal))) {
      await context.builder.createCollection(journal, (c) => {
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
