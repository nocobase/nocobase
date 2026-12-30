/** Reading the items of a sync and the history, page by page. */
import type { DatabaseConnection } from '@nocobase/db';

import type { RunResult } from '../../shared/contracts.js';
import {
  type ItemKind,
  type ItemResult,
  type ListMeta,
  type NoteCode,
  type RunItem,
  type RunItemListMeta,
  type RunSource,
  type RunSummary,
} from '../../shared/runs.js';
import type { SourceEntry } from '../config.js';
import { countsOf, type ItemRow, type RunRow } from './rows.js';

export interface RunItemQuery {
  readonly planVersion?: string;
  readonly kind: ItemKind;
  readonly result?: readonly ItemResult[];
  readonly note?: NoteCode;
  readonly q?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface RunListQuery {
  readonly sourceId?: string;
  readonly result?: readonly RunResult[];
  readonly orderBy: 'startedAt' | 'startedAt desc';
  readonly page: number;
  readonly pageSize: number;
}

const ITEM_COLUMNS = [
  'externalId',
  'kind',
  'name',
  'username',
  'email',
  'path',
  'result',
  'notes',
  'changes',
  'accountWritten',
  'departmentWritten',
] as const;

export async function listRunItems(
  db: DatabaseConnection,
  runId: string,
  { kind, result, note, q, page, pageSize }: RunItemQuery,
): Promise<{
  data: readonly RunItem[];
  meta: Omit<RunItemListMeta, 'planVersion' | 'root'>;
}> {
  const search = q?.trim().toLowerCase();
  const found = () => {
    const all = db.query
      .selectFrom('userSyncRunItems')
      .where('runId', '=', runId)
      .where('kind', '=', kind);
    // Without a result nothing happens to it. Users are not listed then; departments show where the others are.
    const query =
      kind === 'department' && !result?.length
        ? all
        : all.where('result', 'is not', null);
    return search
      ? query.where((eb) =>
          eb.or(
            (['name', 'username', 'email'] as const).map((field) =>
              eb.fn.escapedLike(
                eb.fn.lower(field),
                eb.val(`%${search.replace(/[!%_]/gu, '!$&')}%`),
              ),
            ),
          ),
        )
      : query;
  };
  let total = 0;
  const results: Partial<Record<ItemResult, number>> = {};
  for (const row of await found()
    .select((eb) => ['result', eb.fn.count('id').as('count')])
    .groupBy('result')
    .execute<{ result: ItemResult | null; count: number | string }>()) {
    if (row.result) results[row.result] = Number(row.count);
    total += Number(row.count);
  }
  const list = () => {
    const rows = found()
      .select([...ITEM_COLUMNS])
      .orderBy('position');
    return result?.length ? rows.where('result', 'in', result) : rows;
  };
  if (kind === 'department') {
    // The tree of a page needs all of them, and one sync has a limited number.
    const rows = (await list().execute<ItemRow>()).filter(
      ({ notes }) => !note || notes.some(({ code }) => code === note),
    );
    return {
      data: rows.map(itemView),
      meta: { total: rows.length, page: 1, pageSize: rows.length, results },
    };
  }
  if (note) {
    // Notes are JSON, which databases search in different ways. They are few and small.
    const matching = (await list().execute<ItemRow>()).filter(({ notes }) =>
      notes.some(({ code }) => code === note),
    );
    return {
      data: matching
        .slice((page - 1) * pageSize, page * pageSize)
        .map(itemView),
      meta: { total: matching.length, page, pageSize, results },
    };
  }
  const rows = await list()
    .limit(pageSize)
    .offset((page - 1) * pageSize)
    .execute<ItemRow>();
  return {
    data: rows.map(itemView),
    meta: {
      total: result?.length
        ? result.reduce((sum, key) => sum + (results[key] ?? 0), 0)
        : total,
      page,
      pageSize,
      results,
    },
  };
}

function itemView(row: ItemRow): RunItem {
  return {
    externalId: row.externalId,
    kind: row.kind,
    name: row.name,
    username: row.username,
    email: row.email,
    path: row.path ?? [],
    result: row.result,
    accountWritten: Boolean(row.accountWritten),
    departmentWritten: Boolean(row.departmentWritten),
    notes: row.notes,
    changes: row.changes ?? [],
  };
}

export async function listRuns(
  db: DatabaseConnection,
  { sourceId, result, orderBy, page, pageSize }: RunListQuery,
  sources: ReadonlyMap<string, SourceEntry>,
  configured: ReadonlySet<string>,
): Promise<{ data: readonly RunSummary[]; meta: ListMeta }> {
  const found = () => {
    let query = db.query
      .selectFrom('userSyncRuns')
      .where('status', '=', 'finished');
    if (sourceId) query = query.where('sourceId', '=', sourceId);
    if (result?.length) query = query.where('result', 'in', result);
    return query;
  };
  const total = await found()
    .select((eb) => [eb.fn.count('id').as('count')])
    .executeTakeFirst<{ count: number | string }>();
  const direction = orderBy === 'startedAt' ? 'asc' : 'desc';
  const rows = await found()
    .select([
      'id',
      'sourceId',
      'sourceName',
      'result',
      'createdCount',
      'linkedCount',
      'updatedCount',
      'errorCount',
      'ignoredCount',
      'reminderCount',
      'actorName',
      'startedAt',
      'finishedAt',
    ])
    .orderBy('startedAt', direction)
    .orderBy('id', direction)
    .limit(pageSize)
    .offset((page - 1) * pageSize)
    .execute<RunRow>();
  return {
    data: rows.map((row) => ({
      id: row.id,
      sourceId: row.sourceId,
      sourceName: sources.get(row.sourceId)?.name ?? row.sourceName,
      sourceDeleted: !configured.has(row.sourceId),
      result: row.result as RunResult,
      counts: countsOf(row),
      actorName: row.actorName,
      startedAt: new Date(row.startedAt).toISOString(),
      finishedAt: row.finishedAt
        ? new Date(row.finishedAt).toISOString()
        : null,
    })),
    meta: { total: Number(total?.count ?? 0), page, pageSize },
  };
}

/** The sources the history has syncs of, including deleted ones with the name they had last. */
export async function listRunSources(
  db: DatabaseConnection,
  sources: ReadonlyMap<string, SourceEntry>,
  configured: ReadonlySet<string>,
): Promise<readonly RunSource[]> {
  const rows = await db.query
    .selectFrom('userSyncRuns')
    .select('sourceId')
    .distinct()
    .where('status', '=', 'finished')
    .execute<{ sourceId: string }>();
  const found = await Promise.all(
    rows.map(async ({ sourceId }): Promise<RunSource> => {
      const last = sources.has(sourceId)
        ? undefined
        : await db.query
            .selectFrom('userSyncRuns')
            .select('sourceName')
            .where('sourceId', '=', sourceId)
            .where('status', '=', 'finished')
            .orderBy('startedAt', 'desc')
            .limit(1)
            .executeTakeFirst<{ sourceName: string }>();
      return {
        sourceId,
        sourceName: sources.get(sourceId)?.name ?? last?.sourceName ?? sourceId,
        deleted: !configured.has(sourceId),
      };
    }),
  );
  return found.sort(
    (left, right) =>
      Number(left.deleted) - Number(right.deleted) ||
      left.sourceName.localeCompare(right.sourceName),
  );
}
