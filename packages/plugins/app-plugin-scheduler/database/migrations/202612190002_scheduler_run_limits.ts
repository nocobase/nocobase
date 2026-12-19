import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// A schedule's `limit` counts its scheduled firings only, so running it by hand does not use it up: definitions get
// `scheduledCount`, starting from the runs recorded so far, which were all scheduled.
//
// The observation deadline and the index on target references served the polling of external targets the former
// executor did; nothing reads them any more.

type Builder = MigrationContext['builder'];

const hasField = async (builder: Builder, collection: string, field: string) =>
  Boolean(
    (await builder.getCollection(collection))?.fields?.some(
      (item) => item.name === field,
    ),
  );

const migration: MigrationDefinition = defineMigration({
  name: '202612190002_scheduler_run_limits',
  // SQLite rebuilds a table to drop a column, and `down` drops a column of the definitions the run history
  // references; its schema builder can turn foreign key checks off for that only outside a transaction. Every step of
  // `up` checks whether it already ran, so an interrupted run completes when it is run again.
  transaction: false,
  async up({ builder, query }: MigrationContext): Promise<void> {
    if (!(await hasField(builder, 'scheduleDefinitions', 'scheduledCount')))
      await builder.alterCollection('scheduleDefinitions', (collection) => {
        collection.integer('scheduledCount', {
          nullable: false,
          defaultValue: 0,
        });
      });
    // The backfill runs whether or not the field was just added, so a run interrupted after adding it, or between two
    // batches, completes when it is run again. A definition still at 0 with runs recorded has not been filled in yet:
    // before this migration, every recorded run was scheduled. Each batch fills in what it selects, so the next one
    // starts after it without a lower bound on the id (Oracle reads an empty string as NULL, which no id is above).
    // QueryAdapter has no column-assignment expression; bounded batches work on every supported database.
    for (;;) {
      const rows = await query
        .selectFrom('schedule_definitions')
        .select(['id', 'runCount'])
        .where('scheduledCount', '=', 0)
        .where('runCount', '>', 0)
        .orderBy('id')
        .limit(500)
        .execute();
      if (rows.length === 0) break;
      for (const row of rows)
        await query
          .updateTable('schedule_definitions')
          .set({ scheduledCount: Number(row.runCount) })
          .where('id', '=', row.id as string)
          .where('scheduledCount', '=', 0)
          .execute();
    }
    if (await hasField(builder, 'scheduleOccurrences', 'observationDeadlineAt'))
      await builder.alterCollection('scheduleOccurrences', (collection) => {
        collection.dropIndex('schedule_occurrences_target_reference_idx');
        collection.dropField('observationDeadlineAt');
      });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.datetimeTz('observationDeadlineAt');
    });
    // Every index made after the target reference index is made again after it, so the schema reads as it did, the
    // index behind the foreign key included. While that one is gone, the `(scheduleId, status)` index serves the key,
    // which MySQL requires.
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.dropIndex('schedule_occurrences_status_keyset_idx');
      collection.dropIndex('schedule_occurrences_schedule_keyset_idx');
      collection.dropIndex('schedule_occurrences_status_idx');
      collection.dropIndex('schedule_occurrences_schedule_scheduled_idx');
      collection.dropIndex('schedule_occurrences_scheduled_idx');
      collection.dropIndex('idx_schedule_occurrences_schedule_id');
    });
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.index(['targetReferenceType', 'targetReferenceId'], {
        name: 'schedule_occurrences_target_reference_idx',
      });
      collection.index(['scheduleId'], {
        name: 'idx_schedule_occurrences_schedule_id',
      });
      collection.index(['scheduledAt', 'id'], {
        name: 'schedule_occurrences_scheduled_idx',
      });
      collection.index(['scheduleId', 'scheduledAt'], {
        name: 'schedule_occurrences_schedule_scheduled_idx',
      });
      collection.index(['status'], {
        name: 'schedule_occurrences_status_idx',
      });
    });
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.dropIndex('schedule_occurrences_schedule_status_idx');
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
    await builder.alterCollection('scheduleDefinitions', (collection) => {
      collection.dropField('scheduledCount');
    });
  },
});

export default migration;
