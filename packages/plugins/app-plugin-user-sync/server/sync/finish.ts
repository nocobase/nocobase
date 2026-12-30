/** Ends a sync: remembers who was seen, counts what happened and removes what only the draft needed. */
import type { DatabaseConnection } from '@nocobase/db';

import {
  ITEM_RESULTS,
  type ItemResult,
  type RunCounts,
} from '../../shared/runs.js';
import { resultOf } from '../plan/summary.js';
import { requireWriting } from './account-writer.js';
import {
  insertSeen,
  recordPaths,
  withoutDepartments,
  type SeenUser,
} from './department-writer.js';
import {
  batches,
  countColumns,
  readItems,
  replaceAll,
  updateOne,
  USER_LINK_COLUMNS,
  type UserItem,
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

/**
 * Runs in one transaction. Refuses, and so rolls back, when the sync was ended as interrupted meanwhile. `markers` says
 * whether the primary departments the source names and the paths of its departments still have to be kept: a write of
 * departments did it, or failed.
 */
export async function finishRun(
  db: DatabaseConnection,
  run: Pick<RunRow, 'id' | 'sourceId' | 'settings' | 'complete'>,
  { markers }: { readonly markers: boolean } = { markers: true },
): Promise<RunCounts> {
  await requireWriting(db, run.id);
  const users = await readItems(db, run.id, 'user');
  if (run.settings.syncUsers) await recordSeen(db, run, users, markers);
  if (run.settings.syncDepartments)
    await recordSeenDepartments(db, run, markers);
  const notWritten = users.filter(({ notes }) =>
    notes.some(({ code }) => code === 'MEMBERSHIP_NOT_WRITTEN'),
  ).length;
  // People without a change are not listed.
  await db.query
    .deleteFrom('userSyncRunItems')
    .where('runId', '=', run.id)
    .where('result', 'is', null)
    .execute();
  const counts = await clearAndCount(db, run.id);
  const at = new Date();
  await db.query
    .updateTable('userSyncRuns')
    .set({
      ...FINISHED,
      ...countColumns(counts),
      result: resultOf(runCounts(counts), notWritten),
      finishedAt: at,
      updatedAt: at,
    })
    .where('id', '=', run.id)
    .execute();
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
    // Their accounts were written, and the step for departments never came.
    await replaceAll(
      transaction,
      'userSyncRunItems',
      (await readItems(transaction, runId, 'user'))
        .filter(
          ({ accountWritten, departmentWritten, data, notes }) =>
            accountWritten &&
            !departmentWritten &&
            data?.plan.membership?.changes &&
            !notes.some(({ code }) => code === 'MEMBERSHIP_NOT_WRITTEN'),
        )
        .map((item) =>
          withoutDepartments(item, { code: 'MEMBERSHIP_NOT_WRITTEN' }),
        ),
    );
    await transaction.query
      .deleteFrom('userSyncRunItems')
      .where('runId', '=', runId)
      .where((eb) =>
        eb.or([
          eb('result', 'is', null),
          eb.and([
            eb('accountWritten', '=', false),
            eb('departmentWritten', '=', false),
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
    settings,
    complete,
  }: Pick<RunRow, 'sourceId' | 'settings' | 'complete'>,
  items: readonly UserItem[],
  markers: boolean,
): Promise<void> {
  const { identityKey } = settings;
  const links = await db.query
    .selectFrom('userSyncUsers')
    .select([...USER_LINK_COLUMNS])
    .where('sourceId', '=', sourceId)
    .execute<UserLinkRow>();
  const known = new Map(links.map((link) => [link.externalId, link]));
  const at = new Date();

  const seen: Record<'active' | 'disabled', string[]> = {
    active: [],
    disabled: [],
  };
  const read = new Set<string>();
  const added: SeenUser[] = [];
  const byDepartment = new Map<string | null, string[]>();
  for (const { externalId, data, result } of items) {
    if (!data?.user) continue;
    read.add(externalId);
    const state = data.user.disabled ? 'disabled' : 'active';
    const link = known.get(externalId);
    const marker =
      markers && result !== 'error' ? data.plan.membership?.marker : undefined;
    if (link) {
      seen[state].push(link.id);
      if (marker && marker.departmentId !== link.primaryDepartmentId)
        byDepartment.set(marker.departmentId, [
          ...(byDepartment.get(marker.departmentId) ?? []),
          link.id,
        ]);
    } else if (
      data.plan.action === 'none' &&
      data.plan.accountId &&
      result !== 'error'
    ) {
      added.push({
        externalId,
        userId: data.plan.accountId,
        disabled: data.user.disabled,
        owns: data.plan.owns,
        assignmentIds: [],
        primaryDepartmentId: marker?.departmentId ?? null,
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

  for (const [primaryDepartmentId, linkIds] of byDepartment)
    for (const ids of batches(linkIds))
      await db.query
        .updateTable('userSyncUsers')
        .set({ primaryDepartmentId })
        .where('id', 'in', ids)
        .execute();
  await insertSeen(db, { sourceId, settings }, added);
}

async function recordSeenDepartments(
  db: DatabaseConnection,
  { id, sourceId }: Pick<RunRow, 'id' | 'sourceId'>,
  paths: boolean,
): Promise<void> {
  const items = await readItems(db, id, 'department');
  if (paths) await recordPaths(db, sourceId, items);
  const lastSeenAt = new Date();
  for (const batch of batches(items.filter(({ data }) => data?.department)))
    await db.query
      .updateTable('userSyncDepartments')
      .set({ lastSeenAt })
      .where('sourceId', '=', sourceId)
      .where('kind', '=', 'source')
      .where(
        'externalId',
        'in',
        batch.map(({ externalId }) => externalId),
      )
      .execute();
}
