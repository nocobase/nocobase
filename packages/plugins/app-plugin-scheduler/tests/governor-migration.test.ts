import {
  describeMigration,
  verifyMigration,
} from '@nocobase/app-testing/server';
import { expect, it } from 'vitest';

type MigrationConnection = Parameters<
  NonNullable<Parameters<typeof describeMigration>[1]['before']>
>[0]['connection'];

import { schedulerMigrations } from './support/migrations.js';

const LEGACY_RUN: Record<string, unknown> = {
  id: 'legacy-run',
  scheduleId: 'legacy',
  definitionHash: 'hash',
  status: 'succeeded',
  targetType: 'cleanup',
  targetReferenceType: 'task',
  targetReferenceId: '7',
  executionCount: 1,
  scheduledAt: '2026-12-01T03:00:00.000Z',
  startedAt: '2026-12-01T03:00:00.000Z',
  lastStartedAt: '2026-12-01T03:00:00.000Z',
  observationDeadlineAt: '2026-12-01T04:00:00.000Z',
  finishedAt: '2026-12-01T03:00:01.000Z',
  createdAt: '2026-12-01T03:00:00.000Z',
  updatedAt: '2026-12-01T03:00:01.000Z',
};

async function seedHistory(connection: MigrationConnection): Promise<void> {
  const definitions = connection.repository('scheduleDefinitions');
  await definitions.createOne({
    values: { ...definitionRow('legacy', 'api-keys:cleanup'), runCount: 3 },
  });
  // A key with a dot next to the same key with a colon: both must keep a job name of their own.
  await definitions.createOne({
    values: definitionRow('dotted', 'api-keys.cleanup'),
  });
  await definitions.createOne({
    values: definitionRow('percent', 'api-keys%3Acleanup'),
  });
  await connection
    .repository('scheduleOccurrences')
    .createOne({ values: LEGACY_RUN });
}

describeMigration('202612190001_scheduler_governor', {
  sources: schedulerMigrations,
  before: ({ connection }) => seedHistory(connection),
  up: async ({ connection, expectCollection }) => {
    const definitions = expectCollection('scheduleDefinitions');
    for (const field of [
      'scope',
      'jobName',
      'backendName',
      'titleI18n',
      'descriptionI18n',
      'everyMs',
      'activeLeaseToken',
      'activeOccurrenceId',
      'leaseExpiresAt',
    ])
      await definitions.toHaveField(field, { nullable: true });
    for (const field of ['visibility', 'overlap', 'pausable', 'manualTrigger'])
      await definitions.toHaveField(field, { nullable: false });
    await definitions.toHaveIndex(['appName', 'scope', 'jobName'], {
      unique: true,
    });
    const occurrences = expectCollection('scheduleOccurrences');
    for (const field of [
      'durationMs',
      'triggeredByUserId',
      'leaseToken',
      'leaseExpiresAt',
    ])
      await occurrences.toHaveField(field, { nullable: true });
    await occurrences.toHaveField('triggerType', { nullable: false });
    await occurrences.toHaveIndex(['scheduleId', 'scheduledAt', 'id']);
    await occurrences.toHaveIndex(['status', 'scheduledAt', 'id']);

    // A schedule defined with the former defineSchedule() keeps its row, key, history and switch, as a business job.
    const repository = connection.repository('scheduleDefinitions');
    await expect(
      repository.findOne({ filter: { id: 'legacy' } }),
    ).resolves.toMatchObject({
      key: 'api-keys:cleanup',
      scope: '@nocobase/app-plugin-scheduler',
      jobName: 'api-keys%3Acleanup',
      runCount: 3,
      visibility: 'business',
      overlap: 'skip',
      pausable: true,
      manualTrigger: false,
      activeLeaseToken: null,
    });
    await expect(
      repository.findOne({ filter: { id: 'dotted' } }),
    ).resolves.toMatchObject({
      key: 'api-keys.cleanup',
      jobName: 'api-keys.cleanup',
    });
    await expect(
      repository.findOne({ filter: { id: 'percent' } }),
    ).resolves.toMatchObject({ jobName: 'api-keys%253Acleanup' });
    await expect(
      connection
        .repository('scheduleOccurrences')
        .findOne({ filter: { id: 'legacy-run' } }),
    ).resolves.toMatchObject({ scheduleId: 'legacy', status: 'succeeded' });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('scheduleDefinitions').not.toHaveField('scope');
    await expectCollection('scheduleDefinitions').not.toHaveField(
      'activeLeaseToken',
    );
    await expectCollection('scheduleOccurrences').not.toHaveField('leaseToken');
  },
});

describeMigration('202612190002_scheduler_run_limits', {
  sources: schedulerMigrations,
  before: ({ connection }) => seedHistory(connection),
  up: async ({ connection, expectCollection }) => {
    await expectCollection('scheduleDefinitions').toHaveField(
      'scheduledCount',
      { nullable: false },
    );
    // Only the polling of external targets used these.
    const occurrences = expectCollection('scheduleOccurrences');
    await occurrences.not.toHaveField('observationDeadlineAt');
    await occurrences.not.toHaveIndex([
      'targetReferenceType',
      'targetReferenceId',
    ]);
    const repository = connection.repository('scheduleDefinitions');
    await expect(
      repository.findOne({ filter: { id: 'legacy' } }),
    ).resolves.toMatchObject({ runCount: 3, scheduledCount: 3 });
    await expect(
      repository.findOne({ filter: { id: 'dotted' } }),
    ).resolves.toMatchObject({ scheduledCount: 0 });
    await expect(
      connection
        .repository('scheduleOccurrences')
        .findOne({ filter: { id: 'legacy-run' } }),
    ).resolves.toMatchObject({ scheduleId: 'legacy', status: 'succeeded' });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('scheduleOccurrences').toHaveField(
      'observationDeadlineAt',
    );
    await expectCollection('scheduleOccurrences').toHaveIndex([
      'targetReferenceType',
      'targetReferenceId',
    ]);
    await expectCollection('scheduleDefinitions').not.toHaveField(
      'scheduledCount',
    );
  },
});

describeMigration('202612190003_scheduler_attempts', {
  sources: schedulerMigrations,
  before: async ({ connection }) => {
    const { observationDeadlineAt: _dropped, ...run } = LEGACY_RUN;
    await connection
      .repository('scheduleDefinitions')
      .createOne({ values: definitionRow('legacy', 'api-keys:cleanup') });
    await connection
      .repository('scheduleOccurrences')
      .createOne({ values: run });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('scheduleOccurrences').toHaveField('attempt', {
      nullable: true,
    });
    await expect(
      connection
        .repository('scheduleOccurrences')
        .findOne({ filter: { id: 'legacy-run' } }),
    ).resolves.toMatchObject({ status: 'succeeded', attempt: null });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('scheduleOccurrences').not.toHaveField('attempt');
  },
});

it('completes the backfill of scheduled counts after a run interrupted once the field was added', async () => {
  // More definitions than one batch, so the backfill crosses a batch boundary; each id sorts before any later one.
  const ids = Array.from(
    { length: 501 },
    (_, index) => `bulk-${String(index).padStart(3, '0')}`,
  );
  await verifyMigration('202612190002_scheduler_run_limits', {
    sources: schedulerMigrations,
    before: async ({ connection }) => {
      await seedHistory(connection);
      // SQLite limits how many rows one insert may carry.
      for (let start = 0; start < ids.length; start += 100)
        await connection.query
          .insertInto('schedule_definitions')
          .values(
            ids.slice(start, start + 100).map((id) => ({
              ...definitionRow(id, id),
              runCount: 2,
            })),
          )
          .execute();
      // The interrupted run added the field and filled in the first definition only.
      await connection.builder.alterCollection(
        'scheduleDefinitions',
        (collection) => {
          collection.integer('scheduledCount', {
            nullable: false,
            defaultValue: 0,
          });
        },
      );
      await connection.query
        .updateTable('schedule_definitions')
        .set({ scheduledCount: 2 })
        .where('id', '=', ids[0]!)
        .execute();
    },
    up: async ({ connection }) => {
      const rows = await connection.query
        .selectFrom('schedule_definitions')
        .select(['id', 'runCount', 'scheduledCount'])
        .execute();
      expect(rows).toHaveLength(ids.length + 3);
      for (const row of rows)
        expect([row.id, Number(row.scheduledCount)]).toEqual([
          row.id,
          Number(row.runCount),
        ]);
    },
  });
}, 60_000);

function definitionRow(id: string, key: string): Record<string, unknown> {
  const now = '2026-12-01T00:00:00.000Z';
  return {
    id,
    appName: 'main',
    key,
    sourceType: 'code',
    title: 'Clean up',
    definitionHash: 'hash',
    cron: '0 3 * * *',
    timezone: 'UTC',
    enabled: true,
    targetType: 'cleanup',
    targetConfig: {},
    lifecycleState: 'active',
    syncStatus: 'synced',
    runCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}
