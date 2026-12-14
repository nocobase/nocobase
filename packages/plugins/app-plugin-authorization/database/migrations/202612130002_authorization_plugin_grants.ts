import { defineMigration, type MigrationDefinition } from '@nocobase/db';
import {
  defineAuthorizationMigrationV1,
  type AuthorizationMigrationV1,
} from '../../server/migration-v1.js';

// Frozen operations for the built-in plugins, including optional plugins not loaded during upgrade.
const name = '202612130002_authorization_plugin_grants';
const journal = 'authorizationPluginGrantJournal';
const mappings: AuthorizationMigrationV1['mappings'][number][] = [];
const humanOnly: NonNullable<AuthorizationMigrationV1['humanOnly']>[number][] =
  [];
const page = (id: string) => ({ type: 'page', id, action: 'access' });

function migrate(
  type: string,
  id: string,
  action: string,
  options: {
    id?: string;
    action?: string;
    page?: string;
    humanOnly?: boolean;
  } = {},
) {
  const operation = {
    type: 'resource',
    id: options.id ?? id,
    action: options.action ?? action,
  };
  mappings.push({
    from: { type, id, action },
    to: [operation, ...(options.page ? [page(options.page)] : [])],
  });
  if (options.humanOnly) humanOnly.push(operation);
}

// A wildcard opened both endpoints in earlier releases. Preserve it for other pages.
mappings.push({
  from: page('*'),
  to: [
    page('*'),
    { type: 'resource', id: 'databaseExplorer', action: 'read' },
    { type: 'resource', id: 'fileStorage', action: 'read' },
  ],
});

// Only roles inherit UI entries. A key's old page must never become an operation.
migrate('page', 'database-explorer', 'access', {
  id: 'databaseExplorer',
  action: 'read',
  page: 'settings.databaseExplorer',
});
migrate('page', 'file-storage', 'access', {
  id: 'fileStorage',
  action: 'read',
  page: 'settings.fileStorage',
});
migrate('settings', 'file-storage', 'check', { id: 'fileStorage' });

migrate('settings', 'apiKeys', 'read', {
  page: 'settings.apiKeys',
  humanOnly: true,
});
migrate('settings', 'apiKeys', 'manage', { humanOnly: true });
migrate('settings', 'personalApiKeys', 'create', { humanOnly: true });
migrate('settings', 'authentication.settings', 'read', {
  page: 'settings.authentication',
  humanOnly: true,
});

migrate('settings', 'config.application', 'read', { page: 'settings.config' });
migrate('settings', 'config.application', 'update', { action: 'manage' });
migrate('settings', 'foundation.plugins', 'read', { page: 'settings.plugins' });
migrate('settings', 'notification', 'read', { page: 'settings.notifications' });
migrate('settings', 'notification', 'manage');
migrate('settings', 'scheduler.schedules', 'read', {
  page: 'settings.schedules',
});
migrate('settings', 'scheduler.schedules', 'manage');
for (const id of ['demoMode.configuration', 'demoMode.data']) {
  migrate('settings', id, 'read', { page: 'settings.demoMode' });
  migrate('settings', id, id === 'demoMode.data' ? 'manage' : 'configure', {
    action: 'manage',
    humanOnly: true,
  });
}
for (const action of ['customize', 'publish'])
  migrate('tableViews', 'tableViews', action);

migrate('settings', 'kb.indexing', 'read');
migrate('settings', 'kb.indexing', 'configure', {
  action: 'manage',
  humanOnly: true,
});
migrate('settings', 'kb.indexing', 'rebuild');
for (const action of ['read', 'propose', 'edit', 'manage']) {
  for (const level of ['related', 'all']) {
    migrate('kb', 'kb.knowledge', action + '.' + level, {
      humanOnly: action === 'edit' || action === 'manage',
    });
  }
}
const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  mappings,
  humanOnly,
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
