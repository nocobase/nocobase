import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { schedulerMigrations } from './support/migrations.js';

describeMigration('202612190001_scheduler_governor', {
  sources: schedulerMigrations,
  before: async ({ connection }) => {
    await connection
      .repository('scheduleDefinitions')
      .createOne({ values: definitionRow('legacy', 'api-keys:cleanup') });
  },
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

    // A schedule defined with the former defineSchedule() keeps its row, history and switch, as a business job.
    await expect(
      connection
        .repository('scheduleDefinitions')
        .findOne({ filter: { id: 'legacy' } }),
    ).resolves.toMatchObject({
      scope: '@nocobase/app-plugin-scheduler',
      jobName: 'api-keys.cleanup',
      visibility: 'business',
      overlap: 'skip',
      pausable: true,
      manualTrigger: false,
      activeLeaseToken: null,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('scheduleDefinitions').not.toHaveField('scope');
    await expectCollection('scheduleDefinitions').not.toHaveField(
      'activeLeaseToken',
    );
    await expectCollection('scheduleOccurrences').not.toHaveField('leaseToken');
  },
});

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
