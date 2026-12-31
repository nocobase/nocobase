import type { TestDatabase } from '@nocobase/app-testing/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createPruneJob, pruneOccurrences } from '../server/prune.js';
import { definitionIdOf, OCCURRENCES } from '../server/store.js';
import {
  createSchedulerDatabase,
  createSchedulerInstance,
  occurrences,
  visibleJob,
  type SchedulerInstance,
} from './support/scheduler.js';

const DAY = 86_400_000;
const NOW = new Date('2026-12-19T00:00:00.000Z');
const scheduleId = definitionIdOf('main', 'reports', 'nightly');

let db: TestDatabase;
let node: SchedulerInstance;

beforeEach(async () => {
  db = await createSchedulerDatabase();
  node = await createSchedulerInstance(() => db.database);
  await node.executor().addJob(visibleJob());
  await node.executor().setup();
});

afterEach(async () => {
  await node.dispose();
  await db.destroy();
});

let sequence = 0;
async function run(daysAgo: number, status: string, extra = {}) {
  sequence += 1;
  const at = new Date(NOW.getTime() - daysAgo * DAY + sequence);
  const id = `run-${String(sequence).padStart(4, '0')}`;
  await db.database
    .query()
    .insertInto(OCCURRENCES)
    .values({
      id,
      scheduleId,
      definitionHash: 'hash',
      status,
      reason: null,
      targetType: 'job',
      resultSummary: null,
      executionCount: 1,
      scheduledAt: at,
      startedAt: at,
      lastStartedAt: at,
      finishedAt: status === 'running' || status === 'pending' ? null : at,
      createdAt: at,
      updatedAt: at,
      triggerType: 'scheduled',
      durationMs: 1,
      triggeredByUserId: null,
      leaseToken: null,
      leaseExpiresAt: null,
      ...extra,
    })
    .execute();
  return id;
}

function prune(settings: {
  retentionDays: number;
  maxOccurrencesPerSchedule: number;
}) {
  return pruneOccurrences({
    database: () => db.database,
    appName: 'main',
    settings: () => ({ ...settings, autoPrune: true }),
    governor: node.governor,
    now: () => NOW,
  });
}

describe('prune-occurrences', () => {
  it('deletes runs older than the retention window', async () => {
    const old = await run(40, 'succeeded');
    const oldFailure = await run(31, 'failed');
    const recent = await run(2, 'succeeded');
    const summary = await prune({
      retentionDays: 30,
      maxOccurrencesPerSchedule: 100,
    });
    const ids = (await occurrences(db.database)).map((row) => row.id);
    expect(ids).toEqual([recent]);
    expect(ids).not.toContain(old);
    expect(ids).not.toContain(oldFailure);
    expect(summary).toMatchObject({ deletedExpired: 2, deletedOverLimit: 0 });
  });

  it('keeps the newest runs per schedule, and failures inside the window beyond the limit', async () => {
    const failure = await run(10, 'failed');
    const interrupted = await run(9, 'interrupted');
    const older = [];
    for (let day = 8; day >= 4; day -= 1)
      older.push(await run(day, 'succeeded'));
    const newest = [];
    for (let day = 3; day >= 1; day -= 1)
      newest.push(await run(day, 'succeeded'));
    const summary = await prune({
      retentionDays: 30,
      maxOccurrencesPerSchedule: 3,
    });
    const ids = (await occurrences(db.database)).map((row) => row.id);
    expect(new Set(ids)).toEqual(new Set([failure, interrupted, ...newest]));
    expect(summary.deletedOverLimit).toBe(older.length);
  });

  it('closes a run whose instance stopped and a manual run nobody picked up, and never deletes open runs', async () => {
    const zombie = await run(3, 'running', { leaseToken: 'lost' });
    const stuck = await run(2, 'pending', { triggerType: 'manual' });
    const fresh = await run(0, 'pending', { triggerType: 'manual' });
    const summary = await prune({
      retentionDays: 1,
      maxOccurrencesPerSchedule: 100,
    });
    const rows = new Map(
      (await occurrences(db.database)).map((row) => [row.id, row]),
    );
    expect(rows.get(zombie)).toBeUndefined();
    expect(rows.get(stuck)).toBeUndefined();
    expect(rows.get(fresh)).toMatchObject({ status: 'pending' });
    expect(summary.closedRuns).toBe(2);
    const kept = await run(0.01, 'running', { leaseToken: 'lost' });
    await prune({ retentionDays: 30, maxOccurrencesPerSchedule: 100 });
    expect(
      (await occurrences(db.database)).find((row) => row.id === kept),
    ).toMatchObject({ status: 'interrupted', reason: 'lease-expired' });
  });

  it('is a system schedule nobody can pause or run by hand', () => {
    const job = createPruneJob({
      database: () => db.database,
      appName: 'main',
      settings: () => ({
        retentionDays: 90,
        maxOccurrencesPerSchedule: 1000,
        autoPrune: true,
      }),
      governor: node.governor,
    });
    expect(job).toMatchObject({
      name: 'prune-occurrences',
      options: { cron: '0 4 * * *', tz: 'UTC' },
      meta: {
        visibility: 'system',
        pausable: false,
        manualTrigger: false,
        title: { key: 'jobs.pruneOccurrences.title' },
      },
    });
  });
});
