import { randomBytes } from 'node:crypto';

import type { DatabaseConnection } from '@nocobase/db';

import {
  RUN_RESULTS,
  type RunResult,
  type SourceLastRun,
  type WritingRun,
} from '../../shared/contracts.js';
import type { SettingReads } from './reads.js';

const SOURCE_CHANGED = 'sourceChanged';
/** Before the random part that tells one change being saved from another. */
const HELD = 'changing:';

/** The finished sync that started last, or `null`. */
export async function lastRunOf(
  db: DatabaseConnection,
  sourceId: string,
): Promise<SourceLastRun | null> {
  const row = await db.query
    .selectFrom('userSyncRuns')
    .select(['id', 'result', 'startedAt'])
    .where('sourceId', '=', sourceId)
    .where('status', '=', 'finished')
    .orderBy('startedAt', 'desc')
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst<{ id: string; result: string; startedAt: Date }>();
  return row
    ? {
        id: row.id,
        result: resultOf(row.result),
        startedAt: new Date(row.startedAt).toISOString(),
      }
    : null;
}

export async function writingRun(
  db: DatabaseConnection,
  now: Date = new Date(),
): Promise<WritingRun | null> {
  const row = await db.query
    .selectFrom('userSyncRuns')
    .select(['id', 'sourceId', 'sourceName', 'deadlineAt'])
    .where('status', '=', 'writing')
    .limit(1)
    .executeTakeFirst<{
      id: string;
      sourceId: string;
      sourceName: string;
      deadlineAt: Date | null;
    }>();
  return row
    ? {
        runId: row.id,
        sourceId: row.sourceId,
        sourceName: row.sourceName,
        overdue: row.deadlineAt !== null && new Date(row.deadlineAt) < now,
      }
    : null;
}

/** Whether a finished sync of the source created, linked or updated anything. */
export async function hasWritten(
  db: DatabaseConnection,
  sourceId: string,
): Promise<boolean> {
  const row = await db.query
    .selectFrom('userSyncRuns')
    .select('id')
    .where('sourceId', '=', sourceId)
    .where('status', '=', 'finished')
    .where((eb) =>
      eb.or([
        eb('createdCount', '>', 0),
        eb('linkedCount', '>', 0),
        eb('updatedCount', '>', 0),
      ]),
    )
    .limit(1)
    .executeTakeFirst();
  return row !== undefined;
}

/** The directory a source last wrote data from, or `undefined` when it never did. */
export async function writtenIdentity(
  db: DatabaseConnection,
  sourceId: string,
): Promise<string | undefined> {
  const row = await db.query
    .selectFrom('userSyncRuns')
    .select('settings')
    .where('sourceId', '=', sourceId)
    .where('status', '=', 'finished')
    .where((eb) =>
      eb.or([
        eb('createdCount', '>', 0),
        eb('linkedCount', '>', 0),
        eb('updatedCount', '>', 0),
      ]),
    )
    .orderBy('startedAt', 'desc')
    .limit(1)
    .executeTakeFirst<{ settings: { readonly identityKey?: string } }>();
  return row?.settings.identityKey;
}

/**
 * Ends one draft for good and removes everything that was read, compared and planned for it, in one transaction. Only
 * `reason` stays, for the page to show. Nothing happens unless it is a draft that can still go on.
 */
export async function closeDraft(
  db: DatabaseConnection,
  runId: string,
  reason: Readonly<Record<string, unknown>>,
): Promise<boolean> {
  return db.transaction(async (transaction) => {
    const { updatedCount } = await transaction.query
      .updateTable('userSyncRuns')
      .set({
        reviewBase: null,
        planVersion: null,
        // Names entries of the directory.
        issues: null,
        createdCount: 0,
        linkedCount: 0,
        updatedCount: 0,
        errorCount: 0,
        ignoredCount: 0,
        reminderCount: 0,
        invalidReason: null,
        ...reason,
        updatedAt: new Date(),
      })
      .where('id', '=', runId)
      .where('status', '=', 'draft')
      .where('phase', '!=', 'readFailed')
      .where((eb) =>
        eb.or([
          eb('invalidReason', 'is', null),
          eb('invalidReason', '!=', SOURCE_CHANGED),
        ]),
      )
      .execute();
    if (!updatedCount) return false;
    await transaction.query
      .deleteFrom('userSyncRunItems')
      .where('runId', '=', runId)
      .execute();
    return true;
  });
}

/** Keeps one sync from being confirmed, because its source points at another directory or is gone. */
export const invalidateDraft = (
  db: DatabaseConnection,
  runId: string,
): Promise<boolean> => closeDraft(db, runId, { invalidReason: SOURCE_CHANGED });

/**
 * Keeps a draft from being confirmed while a change of its source is saved, without removing anything yet: the save can
 * still fail. Returns what `releaseDraft` needs, or `undefined` when there is no draft left to keep.
 */
export async function holdDraft(
  db: DatabaseConnection,
  runId: string,
): Promise<string | undefined> {
  const hold = `${HELD}${randomBytes(8).toString('hex')}`;
  const { updatedCount } = await db.query
    .updateTable('userSyncRuns')
    .set({ invalidReason: hold, updatedAt: new Date() })
    .where('id', '=', runId)
    .where('status', '=', 'draft')
    .where('phase', '!=', 'readFailed')
    .where('invalidReason', 'is', null)
    .execute();
  if (updatedCount) return hold;
  // Held by another change, which may fail and release it while this one is saved: neither can have it back then.
  await invalidateDraft(db, runId);
  return undefined;
}

/** Lets the draft go on after the change it was held for was not saved. */
export async function releaseDraft(
  db: DatabaseConnection,
  runId: string,
  hold: string,
): Promise<void> {
  await db.query
    .updateTable('userSyncRuns')
    .set({ invalidReason: null, updatedAt: new Date() })
    .where('id', '=', runId)
    .where('status', '=', 'draft')
    .where('invalidReason', '=', hold)
    .execute();
}

/** Whether a change of the source is being saved, so that it is not known yet whether the draft goes on. */
export const isHeld = (invalidReason: string | null): boolean =>
  invalidReason?.startsWith(HELD) === true;

export interface OpenDraft {
  readonly id: string;
  readonly sourceId: string;
  readonly invalidReason: string | null;
  readonly settings: {
    readonly sourceKey?: string | null;
    readonly configRevision?: string;
    readonly authenticatorReads?: SettingReads;
  };
}

/** The drafts that were not ended. There is one at most, which may be held. */
export async function openDrafts(
  db: DatabaseConnection,
): Promise<readonly OpenDraft[]> {
  const drafts = await db.query
    .selectFrom('userSyncRuns')
    .select(['id', 'sourceId', 'invalidReason', 'settings'])
    .where('status', '=', 'draft')
    .execute<OpenDraft>();
  return drafts.filter(({ invalidReason }) => invalidReason !== SOURCE_CHANGED);
}

/** The departments a source created or took over. */
export async function departmentsOf(
  db: DatabaseConnection,
  sourceId: string,
): Promise<ReadonlySet<string>> {
  const rows = await db.query
    .selectFrom('userSyncDepartments')
    .select('departmentId')
    .where('sourceId', '=', sourceId)
    .execute<{ departmentId: string }>();
  return new Set(rows.map(({ departmentId }) => departmentId));
}

/**
 * Forgets which records belonged to a deleted source, and to sources whose clean-up did not finish before, together
 * with what was read for a sync of theirs that was not confirmed.
 */
export async function forgetSource(
  db: DatabaseConnection,
  sourceId: string,
  configured: ReadonlySet<string>,
): Promise<void> {
  for (const table of ['userSyncDepartments', 'userSyncUsers']) {
    const rows = await db.query
      .selectFrom(table)
      .select('sourceId')
      .distinct()
      .execute<{ sourceId: string }>();
    for (const { sourceId: id } of rows)
      if (id === sourceId || !configured.has(id))
        await db.query.deleteFrom(table).where('sourceId', '=', id).execute();
  }
  for (const draft of await openDrafts(db))
    if (draft.sourceId === sourceId || !configured.has(draft.sourceId))
      await invalidateDraft(db, draft.id);
}

function resultOf(value: string): RunResult {
  return RUN_RESULTS.find((result) => result === value) ?? 'failed';
}
