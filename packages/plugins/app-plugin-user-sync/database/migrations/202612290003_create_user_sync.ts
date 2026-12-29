import { createHash } from 'node:crypto';
import {
  defineMigration,
  type FieldDefinition,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/** Applications of one database differ in their table prefix; constraint names have to differ with it. */
async function nameSuffix(
  builder: MigrationContext['builder'],
): Promise<string> {
  const prefix =
    (await builder.getCollection('user'))?.naming?.tablePrefix ?? '';
  return prefix
    ? '_' + createHash('sha256').update(prefix).digest('hex').slice(0, 12)
    : '';
}

/**
 * What user sync keeps: which external department and user belongs to which record, every sync with its items, and the
 * choices made while reviewing. Users and departments are referenced without foreign keys: the department plugin is
 * optional, and a deleted account keeps its row so that it is not created again.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612290003_create_user_sync',

  async up({ builder, connection }: MigrationContext): Promise<void> {
    const suffix = await nameSuffix(builder);
    // Oracle gives a JSON column 4,000 bytes unless told otherwise; the departments and matches kept here outgrow that.
    const json: Partial<FieldDefinition> =
      connection.dialect === 'oracle' ? { db: { nativeType: 'clob' } } : {};

    await builder.createCollection('userSyncDepartments', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('sourceId', { length: 32 }).notNull();
      collection.string('kind', { length: 16 }).notNull();
      collection.string('externalId', { length: 320 }).notNull();
      collection.string('departmentId', { length: 64 }).notNull();
      collection.text('path').nullable();
      collection.datetimeTz('lastSeenAt', { nullable: false });
      collection.primary('id', { name: `pk_user_sync_departments${suffix}` });
      collection.unique(['sourceId', 'kind', 'externalId'], {
        name: `uq_user_sync_dept_external${suffix}`,
      });
      collection.index('departmentId', {
        name: `idx_user_sync_dept_department${suffix}`,
      });
    });

    await builder.createCollection('userSyncUsers', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('sourceId', { length: 32 }).notNull();
      collection.string('externalId', { length: 320 }).notNull();
      collection.string('userId', { length: 64 }).notNull();
      // Equal to `userId` in the one row whose source updates the account, else null: a unique index allows many nulls.
      collection.string('ownedUserId', { length: 64 }).nullable();
      collection.boolean('createdBySync').notNull();
      collection.datetimeTz('linkedAt', { nullable: false });
      collection.json('assignmentIds', json).notNull();
      collection.string('primaryDepartmentId', { length: 64 }).nullable();
      collection.string('identityKey', { length: 64 }).notNull();
      collection.string('sourceState', { length: 16 }).notNull();
      collection.datetimeTz('lastSeenAt', { nullable: false });
      collection.primary('id', { name: `pk_user_sync_users${suffix}` });
      collection.unique(['sourceId', 'externalId'], {
        name: `uq_user_sync_users_external${suffix}`,
      });
      collection.unique(['sourceId', 'userId'], {
        name: `uq_user_sync_users_user${suffix}`,
      });
      collection.unique('ownedUserId', {
        name: `uq_user_sync_users_owned${suffix}`,
      });
      collection.index('userId', {
        name: `idx_user_sync_users_user${suffix}`,
      });
    });

    await builder.createCollection('userSyncRuns', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('sourceId', { length: 32 }).notNull();
      collection.string('sourceName', { length: 100 }).notNull();
      collection.string('status', { length: 16 }).notNull();
      collection.string('result', { length: 16 }).nullable();
      // 1 while the sync is not finished, else null, so that only one can be unfinished.
      collection.integer('activeSlot').nullable();
      collection.string('phase', { length: 16 }).nullable();
      collection.json('error', json).nullable();
      collection.string('invalidReason', { length: 32 }).nullable();
      collection.string('actorId', { length: 64 }).notNull();
      collection.string('actorName', { length: 255 }).notNull();
      collection.json('settings', json).notNull();
      collection.json('reviewBase', json).nullable();
      collection.string('planVersion', { length: 64 }).nullable();
      for (const count of ['usersRead', 'departmentsRead'])
        collection.integer(count).notNull().defaultTo(0);
      collection.boolean('complete').notNull().defaultTo(false);
      collection.json('issues', json).nullable();
      for (const count of [
        'createdCount',
        'linkedCount',
        'updatedCount',
        'errorCount',
        'ignoredCount',
        'reminderCount',
      ])
        collection.integer(count).notNull().defaultTo(0);
      collection.datetimeTz('startedAt', { nullable: false });
      collection.datetimeTz('confirmedAt', { nullable: true });
      collection.datetimeTz('finishedAt', { nullable: true });
      collection.datetimeTz('deadlineAt', { nullable: true });
      collection.datetimeTz('updatedAt', { nullable: false });
      collection.primary('id', { name: `pk_user_sync_runs${suffix}` });
      collection.unique('activeSlot', {
        name: `uq_user_sync_runs_active${suffix}`,
      });
      collection.index(['sourceId', 'startedAt'], {
        name: `idx_user_sync_runs_source${suffix}`,
      });
      collection.index(['status', 'startedAt'], {
        name: `idx_user_sync_runs_status${suffix}`,
      });
    });

    await builder.createCollection('userSyncRunItems', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('runId', { length: 64 }).notNull();
      collection.string('kind', { length: 16 }).notNull();
      collection.string('externalId', { length: 320 }).notNull();
      collection.integer('position').notNull();
      collection.string('name', { length: 255 }).nullable();
      collection.string('username', { length: 255 }).nullable();
      collection.string('email', { length: 320 }).nullable();
      collection.string('result', { length: 16 }).nullable();
      collection.json('notes', json).notNull();
      collection.json('changes', json).nullable();
      collection.json('path', json).nullable();
      collection.boolean('accountWritten').notNull().defaultTo(false);
      collection.boolean('departmentWritten').notNull().defaultTo(false);
      collection.json('data', json).nullable();
      collection.primary('id', { name: `pk_user_sync_run_items${suffix}` });
      collection.unique(['runId', 'kind', 'externalId'], {
        name: `uq_user_sync_items_external${suffix}`,
      });
      collection.unique(['runId', 'kind', 'position'], {
        name: `uq_user_sync_items_position${suffix}`,
      });
      collection.foreignKey('runId', {
        name: `fk_user_sync_items_run${suffix}`,
        references: { collection: 'userSyncRuns', fields: ['id'] },
        onDelete: 'cascade',
      });
    });

    await builder.createCollection('userSyncDecisions', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('runId', { length: 64 }).notNull();
      collection.string('sourceId', { length: 32 }).notNull();
      collection.string('kind', { length: 16 }).notNull();
      collection.string('externalId', { length: 320 }).notNull();
      collection.string('name', { length: 255 }).nullable();
      collection.json('matches', json).notNull();
      collection.string('reason', { length: 32 }).notNull();
      collection.string('action', { length: 16 }).notNull();
      collection.string('targetId', { length: 64 }).nullable();
      collection.string('newName', { length: 100 }).nullable();
      collection.string('actorId', { length: 64 }).notNull();
      collection.string('actorName', { length: 255 }).notNull();
      collection.datetimeTz('createdAt', { nullable: false });
      collection.string('restoredById', { length: 64 }).nullable();
      collection.string('restoredByName', { length: 255 }).nullable();
      collection.datetimeTz('restoredAt', { nullable: true });
      collection.primary('id', { name: `pk_user_sync_decisions${suffix}` });
      collection.unique(['runId', 'kind', 'externalId'], {
        name: `uq_user_sync_decisions_item${suffix}`,
      });
      collection.index(['sourceId', 'kind', 'externalId', 'createdAt'], {
        name: `idx_user_sync_decisions_last${suffix}`,
      });
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    for (const name of [
      'userSyncDecisions',
      'userSyncRunItems',
      'userSyncRuns',
      'userSyncUsers',
      'userSyncDepartments',
    ])
      await builder.dropCollection(name);
  },
});

export default migration;
