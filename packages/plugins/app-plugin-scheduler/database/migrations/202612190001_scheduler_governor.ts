import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// Schedules are now registered with @nocobase/jobs (`addJob` with `meta.visibility`) and recorded by the Scheduler's
// control plane. A definition is identified by the package that registered it (`scope`) and its job name, carries
// what the administration page may do with it, and holds the lease of the firing running it. Every occurrence
// records how it was triggered, how long it took and the lease it ran under.
//
// Definitions written by `defineSchedule` keep their rows and history: they now belong to the Scheduler's own scope
// under their key (with `:`, which job names cannot contain, written as `.`), stay switchable as before and cannot
// be run by hand.
const SCHEDULER_SCOPE = '@nocobase/app-plugin-scheduler';

const migration: MigrationDefinition = defineMigration({
  name: '202612190001_scheduler_governor',
  async up({ builder, query }: MigrationContext): Promise<void> {
    await builder.alterCollection('scheduleDefinitions', (collection) => {
      collection.string('scope');
      collection.string('jobName');
      collection.string('backendName');
      collection.string('visibility', {
        nullable: false,
        defaultValue: 'business',
      });
      collection.text('titleI18n');
      collection.text('descriptionI18n');
      collection.integer('everyMs');
      collection.string('overlap', { nullable: false, defaultValue: 'skip' });
      collection.boolean('pausable', { nullable: false, defaultValue: false });
      collection.boolean('manualTrigger', {
        nullable: false,
        defaultValue: false,
      });
      collection.string('activeLeaseToken');
      collection.string('activeOccurrenceId');
      collection.datetimeTz('leaseExpiresAt');
    });
    // QueryAdapter has no column-assignment expression; bounded batches work on every supported database.
    for (;;) {
      const rows = await query
        .selectFrom('schedule_definitions')
        .select(['id', 'key'])
        .where('scope', 'is', null)
        .orderBy('id')
        .limit(500)
        .execute();
      if (rows.length === 0) break;
      for (const row of rows)
        await query
          .updateTable('schedule_definitions')
          .set({
            scope: SCHEDULER_SCOPE,
            jobName: String(row.key).replaceAll(':', '.'),
            visibility: 'business',
            pausable: true,
            manualTrigger: false,
          })
          .where('id', '=', row.id as string)
          .execute();
    }
    await builder.alterCollection('scheduleDefinitions', (collection) => {
      collection.unique(['appName', 'scope', 'jobName'], {
        name: 'schedule_definitions_scope_job_unique',
        mode: 'index',
      });
      collection.index(['appName', 'lifecycleState', 'visibility'], {
        name: 'schedule_definitions_lifecycle_visibility_idx',
      });
    });
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.string('triggerType', {
        nullable: false,
        defaultValue: 'scheduled',
      });
      collection.integer('durationMs');
      collection.string('triggeredByUserId');
      collection.string('leaseToken');
      collection.datetimeTz('leaseExpiresAt');
    });
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.index(['scheduleId', 'status'], {
        name: 'schedule_occurrences_schedule_status_idx',
      });
      collection.index(['scheduleId', 'scheduledAt', 'id'], {
        name: 'schedule_occurrences_schedule_keyset_idx',
        order: { scheduledAt: 'desc', id: 'desc' },
      });
      collection.index(['status', 'scheduledAt', 'id'], {
        name: 'schedule_occurrences_status_keyset_idx',
        order: { scheduledAt: 'desc', id: 'desc' },
      });
    });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.dropIndex('schedule_occurrences_status_keyset_idx');
      collection.dropIndex('schedule_occurrences_schedule_keyset_idx');
      collection.dropIndex('schedule_occurrences_schedule_status_idx');
    });
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.dropField('leaseExpiresAt');
      collection.dropField('leaseToken');
      collection.dropField('triggeredByUserId');
      collection.dropField('durationMs');
      collection.dropField('triggerType');
    });
    await builder.alterCollection('scheduleDefinitions', (collection) => {
      collection.dropIndex('schedule_definitions_lifecycle_visibility_idx');
      collection.dropIndex('schedule_definitions_scope_job_unique');
    });
    await builder.alterCollection('scheduleDefinitions', (collection) => {
      collection.dropField('leaseExpiresAt');
      collection.dropField('activeOccurrenceId');
      collection.dropField('activeLeaseToken');
      collection.dropField('manualTrigger');
      collection.dropField('pausable');
      collection.dropField('overlap');
      collection.dropField('everyMs');
      collection.dropField('descriptionI18n');
      collection.dropField('titleI18n');
      collection.dropField('visibility');
      collection.dropField('backendName');
      collection.dropField('jobName');
      collection.dropField('scope');
    });
  },
});

export default migration;
