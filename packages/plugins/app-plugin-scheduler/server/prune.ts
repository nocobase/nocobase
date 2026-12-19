import type { DatabaseManager, Row } from '@nocobase/db';
import type { ScheduleJob } from '@nocobase/jobs';

import type { SchedulerSettings } from './config.js';
import type { SchedulerGovernor } from './governor.js';
import {
  DEFINITIONS,
  OCCURRENCES,
  leaseLost,
  type DefinitionLease,
  type OccurrenceRow,
} from './store.js';

export const PRUNE_JOB_NAME = 'prune-occurrences';
/** Rows read or deleted per statement. */
const BATCH = 500;
const DAY_MS = 86_400_000;
/** A manual run nobody picked up within a day will not start any more. */
const PENDING_TTL_MS = DAY_MS;
/** Runs kept beyond the per-schedule limit while they are inside the retention window. */
const FAILURES = ['failed', 'interrupted'];
/** Runs never deleted while they are open. */
const OPEN = ['running', 'pending'];

export interface PruneOptions {
  readonly database: () => DatabaseManager;
  readonly appName: string;
  readonly settings: () => SchedulerSettings;
  readonly governor: SchedulerGovernor;
  readonly now?: () => Date;
}

export interface PruneSummary extends Record<string, unknown> {
  readonly retentionDays: number;
  readonly maxOccurrencesPerSchedule: number;
  readonly deletedExpired: number;
  readonly deletedOverLimit: number;
  readonly closedRuns: number;
}

/**
 * Bounds the run history by two limits, in batches: runs planned before `retentionDays` ago go, then each schedule
 * keeps its newest `maxOccurrencesPerSchedule` runs, failed runs inside the retention window included beyond it, so a
 * failure stays visible for as long as the history is kept. It also closes runs whose process stopped without
 * reporting back: `running` ones that lost their lease and manual ones never picked up.
 */
export async function pruneOccurrences(
  options: PruneOptions,
  signal?: AbortSignal,
): Promise<PruneSummary> {
  const { retentionDays, maxOccurrencesPerSchedule } = options.settings();
  const now = options.now?.() ?? new Date();
  const db = options.database();
  const owned = () =>
    db
      .query()
      .selectFrom(`${OCCURRENCES} as o`)
      .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
      .where('d.appName', '=', options.appName);
  const remove = async (ids: readonly unknown[]) => {
    if (!ids.length) return 0;
    const result = await db
      .query()
      .deleteFrom(OCCURRENCES)
      .where('id', 'in', [...ids])
      .execute();
    return result.deletedCount ?? ids.length;
  };

  const closedRuns = await closeAbandoned(options, now, signal);

  const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
  let deletedExpired = 0;
  while (!signal?.aborted) {
    const ids = await owned()
      .where('o.scheduledAt', '<', cutoff)
      .where('o.status', 'not in', OPEN)
      .limit(BATCH)
      .pluck<string>('o.id');
    deletedExpired += await remove(ids);
    if (ids.length < BATCH) break;
  }

  let deletedOverLimit = 0;
  const crowded = await owned()
    .select((eb) => [
      'o.scheduleId as scheduleId',
      eb.fn.countAll().as('total'),
    ])
    .where('o.status', 'not in', [...FAILURES, ...OPEN])
    .groupBy('o.scheduleId')
    .having((eb) => eb(eb.fn.countAll(), '>', maxOccurrencesPerSchedule))
    .execute<Row>();
  for (const { scheduleId, total } of crowded) {
    let excess = Number(total) - maxOccurrencesPerSchedule;
    while (excess > 0 && !signal?.aborted) {
      // The oldest runs that are neither open nor failures go first; the newest stay.
      const ids = await db
        .query()
        .selectFrom(OCCURRENCES)
        .where('scheduleId', '=', String(scheduleId))
        .where('status', 'not in', [...FAILURES, ...OPEN])
        .orderBy('scheduledAt', 'asc')
        .orderBy('id', 'asc')
        .limit(Math.min(excess, BATCH))
        .pluck<string>('id');
      if (!ids.length) break;
      const deleted = await remove(ids);
      deletedOverLimit += deleted;
      excess -= ids.length;
    }
  }

  return {
    retentionDays,
    maxOccurrencesPerSchedule,
    deletedExpired,
    deletedOverLimit,
    closedRuns,
  };
}

/** Closes `running` runs that lost their lease and manual runs nobody picked up. */
async function closeAbandoned(
  options: PruneOptions,
  now: Date,
  signal?: AbortSignal,
): Promise<number> {
  const db = options.database();
  let closed = 0;
  // A lease outlives its last heartbeat by at most its TTL, so a run started within the last minute is never lost.
  const startedBefore = new Date(now.getTime() - 60_000);
  let after = '';
  while (!signal?.aborted) {
    const rows = await db
      .query()
      .selectFrom(`${OCCURRENCES} as o`)
      .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
      .selectAll('o')
      .select([
        'd.overlap as definitionOverlap',
        'd.activeOccurrenceId as definitionActiveOccurrenceId',
        'd.leaseExpiresAt as definitionLeaseExpiresAt',
      ])
      .where('d.appName', '=', options.appName)
      .where('o.status', '=', 'running')
      .where('o.lastStartedAt', '<', startedBefore)
      .where('o.id', '>', after)
      .orderBy('o.id', 'asc')
      .limit(BATCH)
      .execute<OccurrenceRow & DefinitionLease>();
    for (const row of rows) {
      const lost = leaseLost(
        row,
        {
          overlap: row.definitionOverlap,
          activeOccurrenceId: row.definitionActiveOccurrenceId,
          leaseExpiresAt: row.definitionLeaseExpiresAt,
        },
        now,
      );
      if (lost && (await options.governor.closeExpired(row))) closed += 1;
    }
    if (rows.length < BATCH) break;
    after = String(rows.at(-1)!.id);
  }
  const stale = await db
    .query()
    .selectFrom(`${OCCURRENCES} as o`)
    .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
    .where('d.appName', '=', options.appName)
    .where('o.status', '=', 'pending')
    .where('o.createdAt', '<', new Date(now.getTime() - PENDING_TTL_MS))
    .limit(BATCH)
    .pluck<string>('o.id');
  if (stale.length) {
    const result = await db
      .query()
      .updateTable(OCCURRENCES)
      .set({
        status: 'interrupted',
        reason: 'never-started',
        finishedAt: now,
        updatedAt: now,
      })
      .where('id', 'in', stale)
      .where('status', '=', 'pending')
      .execute();
    closed += result.updatedCount ?? 0;
  }
  return closed;
}

/** The Scheduler's own maintenance job: daily, read-only on the administration page. */
export function createPruneJob(options: PruneOptions): ScheduleJob {
  return {
    name: PRUNE_JOB_NAME,
    options: { cron: '0 4 * * *', tz: 'UTC' },
    payload: {},
    meta: {
      title: {
        key: 'jobs.pruneOccurrences.title',
        ns: '@nocobase/app-plugin-scheduler',
      },
      description: {
        key: 'jobs.pruneOccurrences.description',
        ns: '@nocobase/app-plugin-scheduler',
      },
      visibility: 'system',
      overlap: 'skip',
      pausable: false,
      manualTrigger: false,
    },
    execute: ({ signal }) => pruneOccurrences(options, signal),
  };
}
