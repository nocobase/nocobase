/** Ends a sync: remembers who was seen, counts what happened and removes what only the draft needed. */
import { randomUUID } from 'node:crypto';

import type { DatabaseConnection } from '@nocobase/db';

import {
  ITEM_RESULTS,
  type ItemResult,
  type RunCounts,
} from '../../shared/runs.js';
import { resultOf } from '../plan/summary.js';
import { SyncStoppedError } from './account-writer.js';
import {
  batches,
  countColumns,
  insertAll,
  readItems,
  updateOne,
  USER_LINK_COLUMNS,
  type ItemRow,
  type RunRow,
  type UserLinkRow,
} from './rows.js';

const FINISHED = {
  status: 'finished',
  phase: null,
  activeSlot: null,
  reviewBase: null,
  deadlineAt: null,
};

/** Runs in one transaction. Refuses, and so rolls back, when the sync was ended as interrupted meanwhile. */
export async function finishRun(
  db: DatabaseConnection,
  run: Pick<RunRow, 'id' | 'sourceId' | 'settings' | 'complete'>,
): Promise<RunCounts> {
  await recordSeen(db, run, await readItems(db, run.id));
  // People without a change are not listed.
  await db.query
    .deleteFrom('userSyncRunItems')
    .where('runId', '=', run.id)
    .where('result', 'is', null)
    .execute();
  const counts = await clearAndCount(db, run.id);
  const at = new Date();
  const finished = await updateOne(
    db.query
      .updateTable('userSyncRuns')
      .set({
        ...FINISHED,
        ...countColumns(counts),
        result: resultOf(runCounts(counts)),
        finishedAt: at,
        updatedAt: at,
      })
      .where('id', '=', run.id)
      .where('status', '=', 'writing'),
  );
  if (!finished) throw new SyncStoppedError();
  return runCounts(counts);
}

/**
 * Ends a sync whose writing stopped, for instance because the service restarted. Keeps what was written and what went
 * wrong; the rest did not happen. Returns `false` when the sync is still being written after all.
 */
export async function settleInterrupted(
  db: DatabaseConnection,
  runId: string,
  now: Date = new Date(),
): Promise<boolean> {
  return db.transaction(async (transaction) => {
    const settled = await updateOne(
      transaction.query
        .updateTable('userSyncRuns')
        .set({ ...FINISHED, result: 'failed', finishedAt: now, updatedAt: now })
        .where('id', '=', runId)
        .where('status', '=', 'writing')
        .where('deadlineAt', '<', now),
    );
    if (!settled) return false;
    await transaction.query
      .deleteFrom('userSyncRunItems')
      .where('runId', '=', runId)
      .where((eb) =>
        eb.or([
          eb('result', 'is', null),
          eb.and([
            eb('accountWritten', '=', false),
            eb('result', '!=', 'error'),
          ]),
        ]),
      )
      .execute();
    const counts = await clearAndCount(transaction, runId);
    await transaction.query
      .updateTable('userSyncRuns')
      .set(countColumns(counts))
      .where('id', '=', runId)
      .execute();
    return true;
  });
}

async function clearAndCount(
  db: DatabaseConnection,
  runId: string,
): Promise<Record<ItemResult, number>> {
  await db.query
    .updateTable('userSyncRunItems')
    .set({ data: null })
    .where('runId', '=', runId)
    .execute();
  const counts = {
    create: 0,
    link: 0,
    update: 0,
    error: 0,
    ignore: 0,
    reminder: 0,
  };
  for (const result of ITEM_RESULTS)
    counts[result] = await countItems(db, runId, result);
  return counts;
}

async function countItems(
  db: DatabaseConnection,
  runId: string,
  result: ItemResult,
): Promise<number> {
  const row = await db.query
    .selectFrom('userSyncRunItems')
    .select((eb) => [eb.fn.count('id').as('count')])
    .where('runId', '=', runId)
    .where('result', '=', result)
    .executeTakeFirst<{ count: number | string }>();
  return Number(row?.count ?? 0);
}

const runCounts = (counts: Record<ItemResult, number>): RunCounts => ({
  created: counts.create,
  linked: counts.link,
  updated: counts.update,
  errors: counts.error,
  ignored: counts.ignore,
  reminders: counts.reminder,
});

/**
 * Records everyone who was read and has an account, also those nothing was written for, such as people who only ever
 * signed in. Without it nobody would be told once they leave the source.
 */
async function recordSeen(
  db: DatabaseConnection,
  {
    sourceId,
    settings: { identityKey },
    complete,
  }: Pick<RunRow, 'sourceId' | 'settings' | 'complete'>,
  items: readonly ItemRow[],
): Promise<void> {
  const links = await db.query
    .selectFrom('userSyncUsers')
    .select([...USER_LINK_COLUMNS])
    .where('sourceId', '=', sourceId)
    .execute<UserLinkRow>();
  const known = new Map(links.map((link) => [link.externalId, link]));
  const taken = new Set(links.map(({ userId }) => userId));
  const at = new Date();

  const seen: Record<'active' | 'disabled', string[]> = {
    active: [],
    disabled: [],
  };
  const read = new Set<string>();
  const added: {
    externalId: string;
    userId: string;
    state: string;
    owns: boolean;
  }[] = [];
  for (const { externalId, data, result } of items) {
    if (!data?.user) continue;
    read.add(externalId);
    const state = data.user.disabled ? 'disabled' : 'active';
    const link = known.get(externalId);
    if (link) seen[state].push(link.id);
    else if (
      data.plan.action === 'none' &&
      data.plan.accountId &&
      result !== 'error' &&
      !taken.has(data.plan.accountId)
    ) {
      taken.add(data.plan.accountId);
      added.push({
        externalId,
        userId: data.plan.accountId,
        state,
        owns: data.plan.owns,
      });
    }
  }
  for (const state of ['active', 'disabled'] as const)
    for (const ids of batches(seen[state]))
      await db.query
        .updateTable('userSyncUsers')
        .set({ sourceState: state, identityKey, lastSeenAt: at })
        .where('id', 'in', ids)
        .execute();
  // Something that could not be read may well be there, so only a complete read says that somebody is gone.
  if (complete)
    for (const ids of batches(
      links.filter((link) => !read.has(link.externalId)).map(({ id }) => id),
    ))
      await db.query
        .updateTable('userSyncUsers')
        .set({ sourceState: 'missing' })
        .where('id', 'in', ids)
        .execute();

  const owned = new Set<string>();
  for (const batch of batches(added))
    for (const { ownedUserId } of await db.query
      .selectFrom('userSyncUsers')
      .select('ownedUserId')
      .where(
        'ownedUserId',
        'in',
        batch.map(({ userId }) => userId),
      )
      .execute<{ ownedUserId: string }>())
      owned.add(ownedUserId);
  await insertAll(
    db,
    'userSyncUsers',
    added.map(({ externalId, userId, state, owns }) => ({
      id: randomUUID(),
      sourceId,
      externalId,
      userId,
      ownedUserId: owns && !owned.has(userId) ? userId : null,
      createdBySync: false,
      linkedAt: at,
      assignmentIds: [],
      primaryDepartmentId: null,
      identityKey,
      sourceState: state,
      lastSeenAt: at,
    })),
  );
}
