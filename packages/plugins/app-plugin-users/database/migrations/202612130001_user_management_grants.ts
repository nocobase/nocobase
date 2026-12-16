import {
  defineAuthorizationMigrationV1,
  type AuthorizationMigrationV1,
} from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Frozen identifiers. This must keep working when the live Users declaration changes.
const name = '202612130001_user_management_grants';
const journal = 'userAuthorizationJournal';
const actions = new Map(
  Object.entries({
    read: 'view',
    invite: 'invite',
    create: 'create',
    update: 'edit',
    delete: 'delete',
    disable: 'disable',
    enable: 'enable',
    'assign-role': 'assignRole',
    'reset-password': 'resetPassword',
    'revoke-sessions': 'revokeSessions',
  }),
);
const resource = { type: 'resource', id: 'users' };
const page = { type: 'page', id: 'settings.users', action: 'access' };

// A wildcard read also opened the page. A grant for an individual account
// opened only that profile. Never turn a named account into directory-wide access.
const prepareGrants: NonNullable<AuthorizationMigrationV1['prepareGrants']> = (
  grants,
  digest,
) => {
  if (!grants.some((grant) => grant.resource.type === 'user')) return grants;
  const rest = grants.filter((grant) => grant.resource.type !== 'user');
  const records = new Map<string, Set<string>>();
  for (const grant of grants) {
    if (grant.resource.type !== 'user') continue;
    for (const entry of grant.actions) {
      if (
        !actions.has(entry.action) ||
        entry.policy != null ||
        !grant.resource.id
      )
        throw new Error(
          'Resolve unsupported legacy user grant before migration',
        );
      const ids = records.get(entry.action) ?? new Set<string>();
      ids.add(grant.resource.id);
      records.set(entry.action, ids);
    }
  }
  for (const [action, ids] of records) {
    if (ids.has('*')) {
      const policy =
        action === 'create' || action === 'invite' || digest
          ? {}
          : { policy: { type: 'composite', scopes: { user: 'allRecords' } } };
      rest.push({
        resource: { type: 'user', id: '*' },
        actions: [{ action, ...policy }],
      });
    } else {
      // Creation and invitations did not target an existing account.
      if (action === 'create' || action === 'invite')
        throw new Error(
          'Resolve targeted user creation grant before migration',
        );
      rest.push({
        resource,
        actions: [
          {
            action: actions.get(action)!,
            policy: {
              scopes: { user: { ids: [...ids].sort(), type: 'records' } },
              type: 'composite',
            },
          },
        ],
      });
    }
  }
  return rest;
};

const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  prepareGrants,
  mappings: [...actions].map(([old, action]) => ({
    from: { type: 'user', id: '*', action: old },
    agentId: 'user',
    to: [{ ...resource, action }, ...(old === 'read' ? [page] : [])],
  })),
  humanOnly: [...actions.values()]
    .filter((action) => action !== 'view')
    .map((action) => ({ ...resource, action })),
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
