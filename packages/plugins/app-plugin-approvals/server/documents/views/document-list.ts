import { QUERY_BATCH_SIZE } from '../../batches.js';
import type { JsonObject } from '@nocobase/lifecycle';
import { compatibleDraft } from '../relations.js';
import { isPluginDraft } from '../lifecycle.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { FlowModel } from '../../compiler/index.js';
import { visibleReference, modelText } from '../../engine/engine.js';
import { allColumns } from '../fields.js';
import { userRefs } from '../users.js';
import type {
  ApprovalDocumentSummary,
  DocumentListQuery,
  DocumentPage,
} from '../../../shared/views.js';
import {
  type Id,
  containsPattern,
  bigIntParam,
  type ListDraft,
  type ListRun,
  type Viewer,
  applicantColumns,
  LIVE_RUN_STATUSES,
  type InitiatorSearch,
  type RunQueryScope,
  parseDocumentIdSearch,
  iso,
} from './shared.js';
import type { ViewContext } from './context.js';
import { draftTitle, versionNosOf } from './presentation.js';
import { relatedDocuments } from './timeline.js';
import { searchUsersByDisplayName } from './people.js';
import {
  countRunsByStatus,
  countRuns,
  findRunPage,
  findEndedRunPage,
  findWaitingRunPage,
  waitingSince,
} from './run-query.js';
import {
  listDocuments,
  activity as loadActivity,
  summaryFields,
  summaryOf,
} from './summary.js';

export async function documents(
  ctx: ViewContext,
  viewer: Viewer,
  query: DocumentListQuery,
): Promise<DocumentPage> {
  const db = ctx.db();
  if (query.refKey !== undefined)
    return documentsByRefKey(ctx, db, viewer, {
      ...query,
      refKey: query.refKey,
    });

  const statuses = query.status?.filter(Boolean) ?? [];
  const sort = query.mine ? 'submitted' : (query.sort ?? 'submitted');
  const trimmedQ = query.q?.trim() ?? '';
  const includeDrafts =
    query.mine &&
    query.versionNo === undefined &&
    (query.includePluginDrafts ||
      statuses.length === 0 ||
      statuses.includes('draft'));
  const runStatuses =
    statuses.length === 0
      ? undefined
      : statuses.filter((status) => status !== 'draft');
  const includeRuns = runStatuses === undefined || runStatuses.length > 0;

  const versionNos = new Map<string, number>();
  let versionIds: Id[] | undefined;
  let versionSubquery = false;
  if (query.versionNo !== undefined) {
    const matchedVersions = await db
      .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
      .findMany({
        filter: (f) =>
          f.and([
            f.number('no').eq(query.versionNo!),
            ...(query.approvalKey
              ? [f.string('key').eq(query.approvalKey)]
              : []),
          ]),
        select: (s) => s.fields('id', 'no'),
        limit: QUERY_BATCH_SIZE + 1,
      });
    if (matchedVersions.length === 0) return emptyDocumentPage(query);
    if (matchedVersions.length > QUERY_BATCH_SIZE) {
      versionSubquery = true;
    } else {
      versionIds = matchedVersions.map((row) => row.id);
      for (const row of matchedVersions) versionNos.set(String(row.id), row.no);
    }
  }

  const start = (query.page - 1) * query.pageSize;
  const { page: pageDrafts, total: draftTotal } = includeDrafts
    ? await draftPage(ctx, db, viewer, query, start)
    : { page: [], total: 0 };

  const initiatorSearch: InitiatorSearch =
    !query.mine && trimmedQ
      ? await searchUsersByDisplayName(db, trimmedQ)
      : { mode: 'none' };
  const scope: RunQueryScope = {
    viewerId: viewer.id,
    mine: query.mine,
    ...(query.approvalKey ? { approvalKey: query.approvalKey } : {}),
    ...(query.versionNo !== undefined ? { versionNo: query.versionNo } : {}),
    ...(versionIds ? { versionIds } : {}),
    versionSubquery,
    hiddenTitles:
      trimmedQ && includeRuns
        ? await ctx.options.definitions.hiddenTitleVersions(query.approvalKey)
        : [],
    trimmedQ,
    ...(trimmedQ ? { documentIdSearch: parseDocumentIdSearch(trimmedQ) } : {}),
    initiatorSearch,
  };

  const counts = { running: 0, returned: 0, finished: 0, all: 0 };
  let runTotal = 0;
  let liveTotal = 0;
  if (!query.mine) {
    const statusCounts = await countRunsByStatus(db, scope);
    for (const row of statusCounts) {
      counts.all += row.count;
      if (LIVE_RUN_STATUSES.has(row.status)) counts.running += row.count;
      else counts.finished += row.count;
      if (row.status === 'returned') counts.returned += row.count;
      if (includeRuns && (!runStatuses || runStatuses.includes(row.status))) {
        runTotal += row.count;
        if (LIVE_RUN_STATUSES.has(row.status)) liveTotal += row.count;
      }
    }
  } else if (includeRuns) {
    runTotal = await countRuns(db, scope, runStatuses);
  }

  const total = draftTotal + runTotal;
  const remaining = query.pageSize - pageDrafts.length;
  const runOffset = Math.max(0, start - draftTotal);

  let pageRuns: ListRun[] = [];
  let waiting: Map<string, Date | string> | undefined;
  if (remaining > 0 && runOffset < runTotal && includeRuns) {
    if (sort === 'submitted') {
      pageRuns = await findRunPage(
        db,
        scope,
        runStatuses,
        'submitted',
        runOffset,
        remaining,
      );
    } else if (sort === 'ended') {
      pageRuns = await findEndedRunPage(
        db,
        scope,
        runStatuses,
        runOffset,
        remaining,
        runTotal,
      );
    } else {
      const result = await findWaitingRunPage(
        ctx,
        db,
        scope,
        runStatuses,
        runOffset,
        remaining,
        liveTotal,
        runTotal,
      );
      pageRuns = result.runs;
      waiting = result.waiting;
    }
  }

  if (!query.mine && waiting === undefined)
    waiting = await waitingSince(ctx, pageRuns);

  const page: (
    { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
  )[] = [
    ...pageDrafts.map((draft) => ({ draft })),
    ...pageRuns.map((run) => ({ run })),
  ];
  const data = await buildDocumentSummaries(
    ctx,
    db,
    viewer,
    query,
    page,
    pageRuns,
    versionNos,
    waiting,
    undefined,
  );
  return {
    data,
    meta: {
      total,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.mine ? {} : { counts }),
    },
  };
}

function emptyDocumentPage(query: DocumentListQuery): DocumentPage {
  return {
    data: [],
    meta: {
      total: 0,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.mine
        ? {}
        : { counts: { running: 0, returned: 0, finished: 0, all: 0 } }),
    },
  };
}

type DraftRow = ListDraft & { versionId: Id; data?: string };
type DraftItem = { document: ListDraft; model: FlowModel };

async function draftPage(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: DocumentListQuery,
  start: number,
) {
  // Match versionFor: a draft needs the flow's current, ready version even when submissions are closed.
  let source = db.query
    .selectFrom(COLLECTIONS.documents + ' as d')
    .innerJoin(COLLECTIONS.flows + ' as f', 'f.key', 'd.approvalKey')
    .innerJoin(COLLECTIONS.versions + ' as v', 'v.id', 'f.currentVersionId')
    .where('v.state', '=', 'ready')
    .where('d.status', '=', 'draft');
  if (query.includePluginDrafts !== undefined)
    source = source.where(
      'd.pluginSource',
      query.includePluginDrafts ? 'is not' : 'is',
      null,
    );
  const reference = query.refKey;
  if (query.mine || !viewer.canView)
    source = source.where('d.applicantId', '=', viewer.id);
  if (query.approvalKey)
    source = source.where('d.approvalKey', '=', query.approvalKey);
  if (reference !== undefined)
    source = source.where('d.refKey', '=', reference);
  else if (query.q?.trim()) {
    const pattern = containsPattern(db, query.q.trim());
    source = source.where((eb) =>
      eb.fn.escapedLike(eb.fn.lower('d.title'), eb.fn.lower(eb.val(pattern))),
    );
  }

  const count = await source
    .select((eb) => [eb.fn.countAll<number | string>().as('count')])
    .executeTakeFirst<{ count: number | string }>();
  const candidates = Number(count?.count ?? 0);
  const page: DraftItem[] = [];
  const dynamic = reference !== undefined || Boolean(query.q);
  if (!candidates || (!dynamic && start >= candidates))
    return { page, total: candidates };

  // Field permissions, localized templates and exact reference visibility depend on the current model.
  // Count those matches in bounded keyset pages, retaining only the requested window.
  const ownApplicants =
    query.q && reference === undefined
      ? await userRefs(db, [viewer.id])
      : undefined;
  const models = new Map<string, FlowModel>();
  let total = 0;
  let after: Id | undefined;
  const limit = dynamic ? QUERY_BATCH_SIZE : query.pageSize;
  for (let read = 0; read < candidates; read += limit) {
    let qb = source
      .select([
        'd.id as id',
        'd.approvalKey as approvalKey',
        'd.refKey as refKey',
        'd.title as title',
        'd.localizedTitles as localizedTitles',
        'd.applicantId as applicantId',
        'd.status as status',
        'd.runId as runId',
        'd.pluginSource as pluginSource',
        'v.id as versionId',
      ])
      .orderBy('d.id', 'asc')
      .limit(limit);
    if (dynamic) qb = qb.select('d.data as data');
    else qb = qb.offset(start);
    if (after !== undefined) qb = qb.where('d.id', '>', bigIntParam(after));
    const rows: DraftRow[] = await qb.execute<DraftRow>();
    if (!rows.length) break;
    const applicants =
      query.q && reference !== undefined
        ? await userRefs(
            db,
            rows.map((row) => row.applicantId),
          )
        : ownApplicants;
    const missing = [
      ...new Set(
        rows
          .map((row) => String(row.versionId))
          .filter((id) => !models.has(id)),
      ),
    ];
    if (missing.length)
      for (const [id, model] of await ctx.options.definitions.models(missing))
        models.set(id, model);
    for (const document of rows) {
      const model = models.get(String(document.versionId));
      if (!model) continue;
      if (dynamic) {
        const draft = compatibleDraft(
          model,
          JSON.parse(document.data!) as JsonObject,
        );
        if (
          reference !== undefined &&
          (document.refKey !== reference ||
            !visibleReference(model, reference, draft.values))
        )
          continue;
        if (
          query.q &&
          !draftTitle(
            ctx,
            document,
            model,
            draft,
            applicants?.get(document.applicantId),
            reference === undefined ? viewer.locale : undefined,
          ).includes(query.q)
        )
          continue;
        total++;
        if (total <= start || page.length >= query.pageSize) continue;
      }
      page.push({ document, model });
    }
    if (!dynamic || rows.length < limit) break;
    after = rows.at(-1)!.id;
  }
  return { page, total: dynamic ? total : candidates };
}

/** Preserves participant-filtered refKey lookups (small per-reference set). */
async function documentsByRefKey(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: DocumentListQuery & { refKey: string },
): Promise<DocumentPage> {
  const statuses = query.status?.filter(Boolean) ?? [];
  const sort = query.mine ? 'submitted' : (query.sort ?? 'submitted');
  const start = (query.page - 1) * query.pageSize;
  const drafts =
    query.versionNo === undefined &&
    (!statuses.length || statuses.includes('draft'))
      ? await draftPage(ctx, db, viewer, query, start)
      : { page: [], total: 0 };
  const needle = query.q?.trim().toLocaleLowerCase();
  const counts = { running: 0, returned: 0, finished: 0, all: 0 };
  const includeManagement = !query.mine && viewer.canView === true;
  const offset = Math.max(0, start - drafts.total);
  const remaining = query.pageSize - drafts.page.length;
  const items: {
    run: ListRun;
    sortAt: number;
    columns: Set<string>;
    model: FlowModel;
  }[] = [];
  let runTotal = 0;
  let before: Id | undefined;
  // A reference can include documents visible only through historical participation.
  // Check access in database pages before counting, and keep only the ordered prefix needed for this page.
  if (
    !query.mine ||
    !statuses.length ||
    statuses.some((status) => status !== 'draft')
  ) {
    do {
      const related = await relatedDocuments(ctx, db, viewer, query, before);
      before = related.next;
      const runs = related.runs;
      const documents = new Map(
        related.documents.map((d) => [String(d.id), d]),
      );
      const refs =
        needle && !query.mine
          ? await userRefs(
              db,
              runs.map((run) => run.initiatorId),
            )
          : undefined;
      const versionNos =
        query.versionNo !== undefined
          ? await versionNosOf(
              db,
              runs.map((run) => run.versionId),
            )
          : undefined;
      const matches = (run: ListRun) =>
        !needle ||
        documents
          .get(String(run.documentId))
          ?.title.toLocaleLowerCase()
          .includes(needle) ||
        String(run.documentId) === query.q?.trim() ||
        (!query.mine &&
          (refs?.get(run.initiatorId)?.nickname ?? '')
            .toLocaleLowerCase()
            .includes(needle));
      const listed: ListRun[] = [];
      for (const run of runs) {
        if (!matches(run)) continue;
        if (
          query.versionNo !== undefined &&
          versionNos?.get(String(run.versionId)) !== query.versionNo
        )
          continue;
        counts.all += 1;
        if (LIVE_RUN_STATUSES.has(run.status)) counts.running += 1;
        else counts.finished += 1;
        if (run.status === 'returned') counts.returned += 1;
        if (statuses.length && !statuses.includes(run.status)) continue;
        listed.push(run);
      }
      runTotal += listed.length;
      if (!remaining) continue;
      const waitingForSort =
        includeManagement && sort === 'waiting'
          ? await waitingSince(ctx, listed)
          : undefined;
      for (const run of listed) {
        const live = LIVE_RUN_STATUSES.has(run.status);
        const since = waitingForSort?.get(String(run.id));
        items.push({
          run,
          columns: related.columns.get(String(run.documentId)) ?? new Set(),
          model: documents.get(String(run.documentId))!.model,
          sortAt:
            sort === 'waiting'
              ? live
                ? Number.MAX_SAFE_INTEGER -
                  new Date(since ?? run.startedAt).getTime()
                : new Date(run.startedAt).getTime()
              : sort === 'ended'
                ? run.endedAt && !live
                  ? Number.MAX_SAFE_INTEGER / 2 +
                    new Date(run.endedAt).getTime()
                  : new Date(run.startedAt).getTime()
                : new Date(run.startedAt).getTime(),
        });
      }
      items.sort((a, b) => b.sortAt - a.sortAt);
      if (items.length > offset + remaining) items.length = offset + remaining;
    } while (before !== undefined);
  }
  const selected = items.slice(offset);
  const pageRuns = selected.map((item) => item.run);
  const page = [...drafts.page.map((draft) => ({ draft })), ...selected];
  const waiting = includeManagement
    ? await waitingSince(ctx, pageRuns)
    : undefined;
  const related = {
    documents: selected,
    columns: new Map(
      selected.map((item) => [String(item.run.documentId), item.columns]),
    ),
  };
  const data = await buildDocumentSummaries(
    ctx,
    db,
    viewer,
    query,
    page,
    pageRuns,
    new Map(),
    waiting,
    related,
  );
  return {
    data,
    meta: {
      total: drafts.total + runTotal,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.mine ? {} : { counts }),
    },
  };
}

async function buildDocumentSummaries(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: DocumentListQuery,
  page: readonly (
    { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
  )[],
  pageRuns: readonly ListRun[],
  versionNos: Map<string, number>,
  waiting: Map<string, Date | string> | undefined,
  related:
    | {
        readonly columns: Map<string, Set<string>>;
        readonly documents: readonly { model: FlowModel }[];
      }
    | undefined,
): Promise<ApprovalDocumentSummary[]> {
  if (page.length === 0) return [];
  const [documents, refs, activity] = await Promise.all([
    listDocuments(
      db,
      page.map((item) =>
        'run' in item ? item.run.documentId : item.draft.document.id,
      ),
    ),
    userRefs(db, [
      ...pageRuns.map((run) => run.initiatorId),
      ...page.flatMap((item) =>
        'draft' in item ? [item.draft.document.applicantId] : [],
      ),
    ]),
    query.mine || (related && !viewer.canView)
      ? Promise.resolve(undefined)
      : loadActivity(
          ctx,
          pageRuns.map((run) => String(run.id)),
        ),
  ]);
  await versionNosOf(
    db,
    pageRuns.map((run) => run.versionId),
    versionNos,
  );
  const models = new Map(
    related?.documents.map(({ model }) => [model.versionId, model]),
  );
  const data: ApprovalDocumentSummary[] = [];
  for (const item of page) {
    if ('draft' in item) {
      const { document, model } = item.draft;
      const stored = documents.get(String(document.id))?.values ?? {};
      const draft = compatibleDraft(model, stored as JsonObject);
      const fields = summaryFields(
        model,
        draft.values,
        ['start'],
        viewer.locale,
      );
      data.push({
        id: String(document.id),
        refKey: visibleReference(model, document.refKey, draft.values),
        approvalKey: model.key,
        name: modelText(model, model.approval.name, viewer.locale),
        icon: model.approval.icon ?? 'file-check',
        title: draftTitle(
          ctx,
          document,
          model,
          draft,
          refs.get(document.applicantId),
          viewer.locale,
        ),
        ...fields,
        status: 'draft',
        ...(isPluginDraft(document) ? { pluginDraft: true } : {}),
        initiator: refs.get(document.applicantId) ?? null,
        versionNo: null,
        currentNodeKey: null,
        currentNodeName: null,
        startedAt: null,
        endedAt: null,
      });
      continue;
    }
    const { run } = item;
    const versionId = String(run.versionId);
    let model = models.get(versionId);
    if (!model) {
      model = await ctx.options.definitions.model(run.versionId);
      models.set(versionId, model);
    }
    const summary = summaryOf(
      ctx,
      run,
      documents.get(String(run.documentId)),
      model,
      refs,
      versionNos.get(versionId) ?? 0,
      query.mine || (related && !viewer.canView)
        ? [
            ...(run.initiatorId === viewer.id
              ? applicantColumns(model, run.status)
              : []),
            ...(related?.columns.get(String(run.documentId)) ?? []),
          ]
        : allColumns(model),
      viewer.locale,
    );
    const runId = String(run.id);
    const seen = activity?.get(runId);
    const since = iso(waiting?.get(runId));
    data.push({
      ...summary,
      ...(waiting ? { waitingSince: since } : {}),
      ...(seen
        ? { assignees: seen.assignees, lastActionAt: seen.lastActionAt }
        : {}),
      ...(seen && LIVE_RUN_STATUSES.has(run.status)
        ? {
            waitingSince: since ?? seen.lastActionAt ?? summary.startedAt,
            unassigned: seen.unassigned,
          }
        : {}),
    });
  }
  return data;
}
