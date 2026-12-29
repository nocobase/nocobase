import type { DatabaseConnection } from '@nocobase/db';

import {
  RUN_RESULTS,
  type RunResult,
  type SourceLastRun,
  type WritingRun,
} from '../../shared/contracts.js';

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

/** Keeps one sync from being confirmed. Nothing happens unless it is a draft. */
export async function invalidateDraft(
  db: DatabaseConnection,
  runId: string,
): Promise<void> {
  await db.query
    .updateTable('userSyncRuns')
    .set({ invalidReason: 'sourceChanged', updatedAt: new Date() })
    .where('id', '=', runId)
    .where('status', '=', 'draft')
    .execute();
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

/** Forgets which records belonged to a deleted source, and to sources whose clean-up did not finish before. */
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
}

function resultOf(value: string): RunResult {
  return RUN_RESULTS.find((result) => result === value) ?? 'failed';
}
