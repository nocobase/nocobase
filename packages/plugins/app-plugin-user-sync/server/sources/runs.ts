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
/** Before a random part. What the draft is held for is in its settings. */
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

/** One change that keeps a draft from going on until it is known whether the change was saved. */
export interface Hold {
  readonly id: string;
  /**
   * The revision of the configuration store the change is saved on top of: while the store still has it, nothing was
   * saved. `null` when only whoever made the hold can tell, and nobody can after a restart.
   */
  readonly revision: string | null;
  readonly since: string;
}

/** How long a change may take to be saved. Whoever makes it is gone when it still has not said how it ended. */
const HOLD_MS = 30_000;

/**
 * Notes a change on a draft, in one statement and without removing anything yet: the change can still fail. Until it is
 * released, nobody can go on with the draft, also after a restart. Returns `false` when there is no draft left to hold.
 */
export const holdDraft = (
  db: DatabaseConnection,
  runId: string,
  hold: Pick<Hold, 'id' | 'revision'>,
): Promise<boolean> =>
  changeHolds(db, runId, (holds) => [
    ...holds,
    { ...hold, since: new Date().toISOString() },
  ]);

/** Lets the draft go on after changes were not saved, unless another one holds it too. */
export const releaseDraft = (
  db: DatabaseConnection,
  runId: string,
  holdIds: readonly string[],
): Promise<boolean> =>
  changeHolds(db, runId, (holds) =>
    holds.filter(({ id }) => !holdIds.includes(id)),
  );

/** Changes the holds of an open draft. `invalidReason` gets a new random part each time, so that no hold is lost. */
async function changeHolds(
  db: DatabaseConnection,
  runId: string,
  change: (holds: readonly Hold[]) => readonly Hold[],
): Promise<boolean> {
  for (;;) {
    const draft = (await openDrafts(db)).find(({ id }) => id === runId);
    if (!draft) return false;
    const { invalidReason, settings } = draft;
    const before = settings.holds ?? [];
    const holds = change(before);
    if (holds.length === before.length) return true;
    const update = db.query
      .updateTable('userSyncRuns')
      .set({
        invalidReason: holds.length
          ? `${HELD}${randomBytes(8).toString('hex')}`
          : null,
        settings: { ...settings, holds },
        updatedAt: new Date(),
      })
      .where('id', '=', runId)
      .where('status', '=', 'draft');
    const { updatedCount } = await (
      invalidReason === null
        ? update.where('invalidReason', 'is', null)
        : update.where('invalidReason', '=', invalidReason)
    ).execute();
    if (updatedCount) return true;
  }
}

/** Whether a change of the source is being saved, so that it is not known yet whether the draft goes on. */
export const isHeld = (invalidReason: string | null): boolean =>
  invalidReason?.startsWith(HELD) === true;

/** Whether the changes a draft is held for had long enough to be saved. */
export const holdsAreOver = ({
  settings: { holds = [] },
}: Pick<OpenDraft, 'settings'>): boolean =>
  holds.every(({ since }) => Date.now() - Date.parse(since) >= HOLD_MS);

/** Whether a change that holds a draft may have been saved, judging by the revision the store has now. */
export const mayBeSaved = (
  { settings: { holds = [] } }: Pick<OpenDraft, 'settings'>,
  revision: string | undefined,
): boolean =>
  !holds.length ||
  revision === undefined ||
  holds.some((hold) => hold.revision !== revision);

export interface OpenDraft {
  readonly id: string;
  readonly sourceId: string;
  readonly invalidReason: string | null;
  readonly settings: {
    readonly sourceKey?: string | null;
    readonly configRevision?: string;
    readonly authenticatorReads?: SettingReads;
    readonly holds?: readonly Hold[];
  };
}

/** The drafts that can still go on. There is one at most, which may be held. */
export async function openDrafts(
  db: DatabaseConnection,
): Promise<readonly OpenDraft[]> {
  const drafts = await db.query
    .selectFrom('userSyncRuns')
    .select(['id', 'sourceId', 'invalidReason', 'settings'])
    .where('status', '=', 'draft')
    .where('phase', '!=', 'readFailed')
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
