import { defineMigration, type MigrationDefinition } from '@nocobase/db';
import { defineAuthorizationMigrationV1 } from '../../server/migration-v1.js';

const name = '202612130002_authorization_data_rules';
const journal = 'authorizationRuleJournal';
const resources = [
  ['default-access', 'defaultAccess'],
  ['sharing-rules', 'sharingRules'],
  ['restriction-rules', 'restrictionRules'],
];
const actions = {
  read: 'view',
  create: 'create',
  update: 'edit',
  delete: 'delete',
};
const userActions = new Map(
  Object.entries({
    read: 'view',
    update: 'edit',
    'reset-password': 'resetPassword',
    'assign-role': 'assignRole',
    'revoke-sessions': 'revokeSessions',
  }),
);

const migration = defineAuthorizationMigrationV1({
  name,
  journal,
  mappings: resources.flatMap(([legacy, id]) =>
    Object.entries(actions).map(([old, action]) => ({
      from: { type: 'settings', id: 'authorization.' + legacy, action: old },
      to: [
        { type: 'resource', id: 'authorization.' + id, action },
        ...(old === 'read'
          ? [{ type: 'page', id: 'settings.' + id, action: 'access' }]
          : []),
      ],
    })),
  ),
  humanOnly: resources.flatMap(([, id]) =>
    Object.values(actions).map((action) => ({
      type: 'resource',
      id: 'authorization.' + id,
      action,
    })),
  ),
  // Only rewrite known bindings. Third-party composites and direct table rules still work as declared.
  prepareRule(rule) {
    if (!(
      (rule.resourceType === 'user' && rule.resourceId === '*') ||
      (['composite', 'resource'].includes(rule.resourceType) &&
        rule.resourceId === 'users')
    ))
      return rule;
    return {
      resourceType: 'resource',
      resourceId: 'users',
      actions: rule.actions.map((entry) => {
        if (entry.scopeKey && !['users', 'user'].includes(entry.scopeKey))
          throw new Error('Resolve unknown user rule slot before migration');
        return {
          ...entry,
          action: userActions.get(entry.action) ?? entry.action,
          scopeKey: 'user',
        };
      }),
    };
  },
});

const definition: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    if (!(await context.builder.hasCollection(journal))) {
      await context.builder.createCollection(journal, (c) => {
        c.string('key', { length: 128 }).primary().notNull();
        c.json('value').notNull();
        c.datetime('updatedAt').notNull();
      });
    }
    await migration.up(context);
  },
  async down(context) {
    await migration.down!(context);
    await context.builder.dropCollection(journal);
  },
});
export default definition;
