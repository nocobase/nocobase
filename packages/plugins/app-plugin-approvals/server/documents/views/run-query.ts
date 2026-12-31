import { chunked } from '../../batches.js';
import type {
  DatabaseConnection,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';
import { COLLECTIONS, USER_COLLECTION } from '../../../shared/names.js';
import { type EventRow, type NodeRunRow } from '../../engine/rows.js';
import {
  type Id,
  LIST_RUN_FIELDS,
  type ListRun,
  LIVE_RUN_STATUSES,
  LIVE_RUN_STATUS_LIST,
  type RunQueryScope,
  containsPattern,
  bigIntParam,
} from './shared.js';
import type { ViewContext } from './context.js';

function usesRunSubquery(scope: RunQueryScope): boolean {
  return scope.versionSubquery || scope.initiatorSearch.mode === 'subquery';
}

function runFilterNodes(
  f: FilterBuilder<ListRun>,
  scope: RunQueryScope,
  statuses?: readonly string[],
  extra: readonly FilterNode[] = [],
): FilterNode[] {
  const nodes: FilterNode[] = [f.boolean('latest').isTrue()];
  if (scope.mine) nodes.push(f.string('initiatorId').eq(scope.viewerId));
  if (scope.approvalKey)
    nodes.push(f.string('approvalKey').eq(scope.approvalKey));
  if (scope.versionIds?.length)
    nodes.push(
      f.or(scope.versionIds.map((id) => f.number('versionId').eq(id))),
    );
  if (scope.trimmedQ) {
    const searchTerms: FilterNode[] = [
      f.and([
        f.string('title').includes(scope.trimmedQ, { mode: 'insensitive' }),
        ...scope.hiddenTitles.map((id) => f.number('versionId').ne(id)),
      ]),
    ];
    searchTerms.push(
      f.string('documentNo').includes(scope.trimmedQ, { mode: 'insensitive' }),
    );
    if (scope.documentIdSearch)
      searchTerms.push(f.number('documentId').eq(scope.documentIdSearch));
    if (scope.initiatorSearch.mode === 'ids') {
      for (const id of scope.initiatorSearch.ids)
        searchTerms.push(f.string('initiatorId').eq(id));
    }
    nodes.push(searchTerms.length === 1 ? searchTerms[0] : f.or(searchTerms));
  }
  if (statuses?.length)
    nodes.push(f.or(statuses.map((status) => f.string('status').eq(status))));
  nodes.push(...extra);
  return nodes;
}

function baseRunSubquery(
  db: DatabaseConnection,
  scope: RunQueryScope,
  statuses?: readonly string[],
) {
  let qb = db.query
    .selectFrom(`${COLLECTIONS.runs} as r`)
    .where('r.latest', '=', true);
  if (scope.mine) qb = qb.where('r.initiatorId', '=', scope.viewerId);
  if (scope.approvalKey) qb = qb.where('r.approvalKey', '=', scope.approvalKey);
  if (scope.versionSubquery && scope.versionNo !== undefined) {
    qb = qb.where((eb) =>
      eb.exists(
        eb
          .selectFrom(`${COLLECTIONS.versions} as v`)
          .select('v.id')
          .whereRef('v.id', '=', 'r.versionId')
          .where('v.no', '=', scope.versionNo!),
      ),
    );
  } else if (scope.versionIds?.length) {
    qb = qb.where(
      'r.versionId',
      'in',
      scope.versionIds.map((id) => bigIntParam(id)),
    );
  }
  if (scope.trimmedQ) {
    qb = qb.where((eb) => {
      const terms = [
        eb.and([
          eb.fn.escapedLike(
            eb.fn.lower('r.title'),
            eb.fn.lower(eb.val(containsPattern(db, scope.trimmedQ))),
          ),
          ...chunked(scope.hiddenTitles).map((ids) =>
            eb('r.versionId', 'not in', ids.map(bigIntParam)),
          ),
        ]),
      ];
      terms.push(
        eb.fn.escapedLike(
          eb.fn.lower('r.documentNo'),
          eb.fn.lower(eb.val(containsPattern(db, scope.trimmedQ))),
        ),
      );
      if (scope.documentIdSearch)
        terms.push(
          eb('r.documentId', '=', bigIntParam(scope.documentIdSearch)),
        );
      if (
        scope.initiatorSearch.mode === 'ids' &&
        scope.initiatorSearch.ids.length > 0
      ) {
        terms.push(eb('r.initiatorId', 'in', scope.initiatorSearch.ids));
      } else if (scope.initiatorSearch.mode === 'subquery') {
        const { fields } = scope.initiatorSearch;
        terms.push(
          eb.exists(
            eb
              .selectFrom(`${USER_COLLECTION} as u`)
              .select('u.id')
              .whereRef('u.id', '=', 'r.initiatorId')
              .where((ueb) =>
                ueb.or(
                  fields.map((field, index) => {
                    const match = ueb.fn.escapedLike(
                      ueb.fn.lower(`u.${field}`),
                      ueb.fn.lower(eb.val(containsPattern(db, scope.trimmedQ))),
                    );
                    if (index === 0) return match;
                    const priorEmpty = fields
                      .slice(0, index)
                      .map((prev) =>
                        ueb.or([
                          ueb(`u.${prev}`, 'is', null),
                          ueb(`u.${prev}`, '=', ''),
                        ]),
                      );
                    return ueb.and([...priorEmpty, match]);
                  }),
                ),
              ),
          ),
        );
      }
      return eb.or(terms);
    });
  }
  if (statuses?.length) qb = qb.where('r.status', 'in', statuses);
  return qb;
}

export async function countRunsByStatus(
  db: DatabaseConnection,
  scope: RunQueryScope,
): Promise<{ status: string; count: number }[]> {
  if (usesRunSubquery(scope)) {
    const rows = await baseRunSubquery(db, scope)
      .select('r.status as status')
      .select((eb) => [eb.fn.countAll<number | string>().as('count')])
      .groupBy('r.status')
      .execute<{ status: string; count: number | string }>();
    return rows.map((row) => ({
      status: row.status,
      count: Number(row.count),
    }));
  }
  const rows = await db.repository<ListRun>(COLLECTIONS.runs).groupBy({
    by: ['status'],
    filter: (f) => f.and(runFilterNodes(f, scope)),
    aggregate: (a) => ({ count: a.count() }),
  });
  return rows.map((row) => ({
    status: row.status,
    count: Number(row.count),
  }));
}

export async function countRuns(
  db: DatabaseConnection,
  scope: RunQueryScope,
  statuses?: readonly string[],
  partition?: 'ended' | 'rest',
): Promise<number> {
  if (usesRunSubquery(scope)) {
    let qb = baseRunSubquery(db, scope, statuses);
    if (partition === 'ended') {
      qb = qb
        .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
        .where('r.endedAt', 'is not', null);
    } else if (partition === 'rest') {
      qb = qb.where((eb) =>
        eb.or([
          eb('r.status', 'in', LIVE_RUN_STATUS_LIST),
          eb('r.endedAt', 'is', null),
        ]),
      );
    }
    const row = await qb
      .select((eb) => [eb.fn.countAll<number | string>().as('count')])
      .executeTakeFirst<{ count: number | string }>();
    return Number(row?.count ?? 0);
  }
  return db.repository<ListRun>(COLLECTIONS.runs).count({
    filter: (f) =>
      f.and(
        runFilterNodes(
          f,
          scope,
          statuses,
          partition ? endedPartitionNodes(f, partition) : [],
        ),
      ),
  });
}

function endedPartitionNodes(
  f: FilterBuilder<ListRun>,
  partition: 'ended' | 'rest',
): FilterNode[] {
  if (partition === 'ended') {
    return [
      f.string('status').ne('running'),
      f.string('status').ne('returned'),
      f.date('endedAt').notEmpty(),
    ];
  }
  return [
    f.or([
      f.string('status').eq('running'),
      f.string('status').eq('returned'),
      f.date('endedAt').empty(),
    ]),
  ];
}

async function loadRunsByIds(
  db: DatabaseConnection,
  ids: readonly Id[],
): Promise<ListRun[]> {
  if (ids.length === 0) return [];
  const ordered = ids.map(String);
  const rows: ListRun[] = [];
  for (const batch of chunked(ordered)) {
    rows.push(
      ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
        filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
        select: (s) => s.fields(...LIST_RUN_FIELDS),
      })),
    );
  }
  const byId = new Map(rows.map((row) => [String(row.id), row]));
  return ordered
    .map((id) => byId.get(id))
    .filter((row): row is ListRun => row !== undefined);
}

export async function findRunPage(
  db: DatabaseConnection,
  scope: RunQueryScope,
  statuses: readonly string[] | undefined,
  order: 'submitted' | 'ended',
  offset: number,
  limit: number,
  partition?: 'ended' | 'rest',
): Promise<ListRun[]> {
  if (limit <= 0) return [];
  if (usesRunSubquery(scope)) {
    let qb = baseRunSubquery(db, scope, statuses);
    if (partition === 'ended') {
      qb = qb
        .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
        .where('r.endedAt', 'is not', null);
    } else if (partition === 'rest') {
      qb = qb.where((eb) =>
        eb.or([
          eb('r.status', 'in', LIVE_RUN_STATUS_LIST),
          eb('r.endedAt', 'is', null),
        ]),
      );
    }
    qb =
      order === 'ended'
        ? qb.orderBy('r.endedAt', 'desc').orderBy('r.id', 'desc')
        : qb.orderBy('r.startedAt', 'desc').orderBy('r.id', 'desc');
    const rows = await qb
      .select('r.id as id')
      .limit(limit)
      .offset(offset)
      .execute<{ id: Id }>();
    return loadRunsByIds(
      db,
      rows.map((row) => row.id),
    );
  }
  return db.repository<ListRun>(COLLECTIONS.runs).findMany({
    filter: (f) =>
      f.and(
        runFilterNodes(
          f,
          scope,
          statuses,
          partition ? endedPartitionNodes(f, partition) : [],
        ),
      ),
    sort: (s) =>
      order === 'ended'
        ? [s.field('endedAt').desc(), s.field('id').desc()]
        : [s.field('startedAt').desc(), s.field('id').desc()],
    select: (s) => s.fields(...LIST_RUN_FIELDS),
    offset,
    limit,
  });
}

export async function findEndedRunPage(
  db: DatabaseConnection,
  scope: RunQueryScope,
  statuses: readonly string[] | undefined,
  offset: number,
  limit: number,
  total: number,
): Promise<ListRun[]> {
  const hasFinishedStatus =
    statuses === undefined ||
    statuses.some((status) => !LIVE_RUN_STATUSES.has(status));
  if (!hasFinishedStatus) {
    return findRunPage(db, scope, statuses, 'submitted', offset, limit);
  }
  const endedCount = await countRuns(db, scope, statuses, 'ended');
  const runs: ListRun[] = [];
  if (offset < endedCount) {
    runs.push(
      ...(await findRunPage(
        db,
        scope,
        statuses,
        'ended',
        offset,
        limit,
        'ended',
      )),
    );
  }
  const left = limit - runs.length;
  if (left > 0 && offset + runs.length < total) {
    runs.push(
      ...(await findRunPage(
        db,
        scope,
        statuses,
        'submitted',
        Math.max(0, offset - endedCount),
        left,
        'rest',
      )),
    );
  }
  return runs;
}

export async function findWaitingRunPage(
  ctx: ViewContext,
  db: DatabaseConnection,
  scope: RunQueryScope,
  statuses: readonly string[] | undefined,
  offset: number,
  limit: number,
  liveTotal: number,
  total: number,
): Promise<{
  runs: ListRun[];
  waiting: Map<string, Date | string>;
}> {
  const runs: ListRun[] = [];
  let waiting = new Map<string, Date | string>();
  const liveStatuses = statuses
    ? statuses.filter((status) => LIVE_RUN_STATUSES.has(status))
    : LIVE_RUN_STATUS_LIST;

  if (offset < liveTotal && liveStatuses.length > 0) {
    const liveStubs: Pick<ListRun, 'id' | 'status' | 'startedAt'>[] =
      usesRunSubquery(scope)
        ? await baseRunSubquery(db, scope, liveStatuses)
            .select([
              'r.id as id',
              'r.status as status',
              'r.startedAt as startedAt',
            ])
            .orderBy('r.id', 'desc')
            .execute<Pick<ListRun, 'id' | 'status' | 'startedAt'>>()
        : await db
            .repository<Pick<ListRun, 'id' | 'status' | 'startedAt'>>(
              COLLECTIONS.runs,
            )
            .findMany({
              filter: (f) => f.and(runFilterNodes(f, scope, liveStatuses)),
              sort: (s) => s.field('id').desc(),
              select: (s) => s.fields('id', 'status', 'startedAt'),
            });
    waiting = await waitingSince(ctx, liveStubs);
    liveStubs.sort((a, b) => {
      const aSince = new Date(
        waiting.get(String(a.id)) ?? a.startedAt,
      ).getTime();
      const bSince = new Date(
        waiting.get(String(b.id)) ?? b.startedAt,
      ).getTime();
      return aSince - bSince || Number(b.id) - Number(a.id);
    });
    const chosenIds = liveStubs
      .slice(offset, offset + limit)
      .map((stub) => stub.id);
    runs.push(...(await loadRunsByIds(db, chosenIds)));
  }

  const left = limit - runs.length;
  if (left > 0 && offset + runs.length < total) {
    const finishedStatuses = statuses?.filter(
      (status) => !LIVE_RUN_STATUSES.has(status),
    );
    if (finishedStatuses === undefined) {
      if (usesRunSubquery(scope)) {
        const rows = await baseRunSubquery(db, scope)
          .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
          .orderBy('r.startedAt', 'desc')
          .orderBy('r.id', 'desc')
          .select('r.id as id')
          .limit(left)
          .offset(Math.max(0, offset - liveTotal))
          .execute<{ id: Id }>();
        runs.push(
          ...(await loadRunsByIds(
            db,
            rows.map((row) => row.id),
          )),
        );
      } else {
        runs.push(
          ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
            filter: (f) =>
              f.and(
                runFilterNodes(f, scope, undefined, [
                  f.string('status').ne('running'),
                  f.string('status').ne('returned'),
                ]),
              ),
            sort: (s) => [s.field('startedAt').desc(), s.field('id').desc()],
            select: (s) => s.fields(...LIST_RUN_FIELDS),
            offset: Math.max(0, offset - liveTotal),
            limit: left,
          })),
        );
      }
    } else if (finishedStatuses.length > 0) {
      runs.push(
        ...(await findRunPage(
          db,
          scope,
          finishedStatuses,
          'submitted',
          Math.max(0, offset - liveTotal),
          left,
        )),
      );
    }
  }
  return { runs, waiting };
}

/**
 * Since when each run in flight waits where it is: the earliest start of its active nodes. A returned run has no
 * active node and waits since it was returned, its last event.
 */
export async function waitingSince(
  ctx: ViewContext,
  runs: readonly Pick<ListRun, 'id' | 'status'>[],
): Promise<Map<string, Date | string>> {
  const result = new Map<string, Date | string>();
  const liveIds = [
    ...new Set(
      runs
        .filter((run) => LIVE_RUN_STATUSES.has(run.status))
        .map((run) => String(run.id)),
    ),
  ];
  if (liveIds.length === 0) return result;
  const db = ctx.db();
  for (const batch of chunked(liveIds)) {
    const nodes = await db
      .repository<Pick<NodeRunRow, 'id' | 'runId' | 'startedAt'>>(
        COLLECTIONS.nodeRuns,
      )
      .findMany({
        filter: (f) =>
          f.and([
            f.string('status').eq('active'),
            f.or(batch.map((id) => f.number('runId').eq(id))),
          ]),
        sort: (s) => s.field('id').asc(),
        select: (s) => s.fields('id', 'runId', 'startedAt'),
      });
    for (const node of nodes) {
      const id = String(node.runId);
      if (!result.has(id)) result.set(id, node.startedAt);
    }
  }
  const rest = liveIds.filter((id) => !result.has(id));
  for (const batch of chunked(rest)) {
    const rows = await db.repository<EventRow>(COLLECTIONS.events).groupBy({
      by: ['runId'],
      filter: (f) => f.or(batch.map((id) => f.number('runId').eq(id))),
      aggregate: (a) => ({ at: a.max('at') }),
    });
    for (const row of rows) {
      if (row.at !== null && row.at !== undefined)
        result.set(String(row.runId), row.at);
    }
  }
  return result;
}
