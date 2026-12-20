import { QUERY_BATCH_SIZE } from '../../batches.js';
import type { JsonObject } from '@nocobase/lifecycle';
import { compatibleDraft } from '../relations.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { FlowModel } from '../../compiler/index.js';
import { visibleReference, modelText } from '../../engine/engine.js';
import { allColumns } from '../fields.js';
import { userRefs, type ApprovalUserRef } from '../users.js';
import type {
  ApprovalDocumentSummary,
  DocumentListQuery,
  DocumentPage,
} from '../../../shared/views.js';
import {
  type Id,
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
    (statuses.length === 0 || statuses.includes('draft'));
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

  const drafts: { document: ListDraft; model: FlowModel }[] = [];
  if (includeDrafts) {
    const draftRows = await db
      .repository<ListDraft>(COLLECTIONS.documents)
      .findMany({
        filter: (f) =>
          f.and([
            f.string('applicantId').eq(viewer.id),
            f.string('status').eq('draft'),
            ...(query.approvalKey
              ? [f.string('approvalKey').eq(query.approvalKey)]
              : []),
            ...(trimmedQ
              ? [f.string('title').includes(trimmedQ, { mode: 'insensitive' })]
              : []),
          ]),
        sort: (s) => s.field('id').asc(),
        select: (s) =>
          s.fields(
            'id',
            'refKey',
            'approvalKey',
            'title',
            'localizedTitles',
            'applicantId',
            'status',
            'runId',
          ),
      });
    const draftModels = new Map<string, FlowModel | undefined>();
    const searchDrafts = trimmedQ
      ? await listDocuments(
          db,
          draftRows.map((row) => row.id),
        )
      : undefined;
    const applicants = trimmedQ ? await userRefs(db, [viewer.id]) : undefined;
    for (const document of draftRows) {
      if (!draftModels.has(document.approvalKey)) {
        draftModels.set(
          document.approvalKey,
          await ctx.options.definitions.versionFor(document.approvalKey),
        );
      }
      const model = draftModels.get(document.approvalKey);
      if (!model) continue;
      if (query.q) {
        const stored = searchDrafts?.get(String(document.id))?.values;
        if (
          !stored ||
          !draftTitle(
            ctx,
            document,
            model,
            compatibleDraft(model, stored as JsonObject),
            applicants?.get(viewer.id),
            viewer.locale,
          ).includes(query.q)
        )
          continue;
      }
      drafts.push({ document, model });
    }
  }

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

  const total = drafts.length + runTotal;
  const start = (query.page - 1) * query.pageSize;
  const pageDrafts = drafts.slice(start, start + query.pageSize);
  const remaining = query.pageSize - pageDrafts.length;
  const runOffset = Math.max(0, start - drafts.length);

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

/** Preserves participant-filtered refKey lookups (small per-reference set). */
async function documentsByRefKey(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: DocumentListQuery & { refKey: string },
): Promise<DocumentPage> {
  const statuses = query.status?.filter(Boolean) ?? [];
  const sort = query.mine ? 'submitted' : (query.sort ?? 'submitted');
  const related = await relatedDocuments(ctx, db, viewer, query);
  const runs = related.runs;
  const titles = new Map(related.documents.map((d) => [String(d.id), d.title]));
  const people = new Set<string>(runs.map((run) => run.initiatorId));
  const drafts: { document: ListDraft; model: FlowModel }[] = [];
  if (statuses.length === 0 || statuses.includes('draft')) {
    const rows = related.documents.filter(
      (document) => document.status === 'draft',
    );
    for (const document of rows) {
      const { model } = document;
      if (query.q && !document.title.includes(query.q)) continue;
      drafts.push({ document, model });
    }
  }
  const refs = await userRefs(db, [
    ...people,
    ...drafts.map(({ document }) => document.applicantId),
  ]);
  const versionNos = await versionNosOf(
    db,
    runs.map((run) => run.versionId),
  );
  const needle = query.q?.trim().toLocaleLowerCase();
  const matches = (run: ListRun) =>
    !needle ||
    titles.get(String(run.documentId))?.toLocaleLowerCase().includes(needle) ||
    String(run.documentId) === query.q?.trim() ||
    (!query.mine &&
      (refs.get(run.initiatorId)?.nickname ?? '')
        .toLocaleLowerCase()
        .includes(needle));
  const counts = { running: 0, returned: 0, finished: 0, all: 0 };
  const listed: ListRun[] = [];
  for (const run of runs) {
    if (!matches(run)) continue;
    if (
      query.versionNo !== undefined &&
      versionNos.get(String(run.versionId)) !== query.versionNo
    )
      continue;
    counts.all += 1;
    if (LIVE_RUN_STATUSES.has(run.status)) counts.running += 1;
    else counts.finished += 1;
    if (run.status === 'returned') counts.returned += 1;
    if (statuses.length && !statuses.includes(run.status)) continue;
    listed.push(run);
  }
  const includeManagement = !query.mine && viewer.canView === true;
  const waitingForSort =
    includeManagement && sort === 'waiting'
      ? await waitingSince(ctx, listed)
      : undefined;
  const items: ({ sortAt: number } & (
    { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
  ))[] = [];
  for (const run of listed) {
    const live = LIVE_RUN_STATUSES.has(run.status);
    const since = waitingForSort?.get(String(run.id));
    items.push({
      run,
      sortAt:
        sort === 'waiting'
          ? live
            ? Number.MAX_SAFE_INTEGER -
              new Date(since ?? run.startedAt).getTime()
            : new Date(run.startedAt).getTime()
          : sort === 'ended'
            ? run.endedAt && !live
              ? Number.MAX_SAFE_INTEGER / 2 + new Date(run.endedAt).getTime()
              : new Date(run.startedAt).getTime()
            : new Date(run.startedAt).getTime(),
    });
  }
  if (query.versionNo === undefined)
    for (const draft of drafts)
      items.push({
        draft,
        sortAt: Number.MAX_SAFE_INTEGER - Number(draft.document.id),
      });
  items.sort((a, b) => b.sortAt - a.sortAt);
  const start = (query.page - 1) * query.pageSize;
  const page = items.slice(start, start + query.pageSize);
  const pageRuns = page.flatMap((item) => ('run' in item ? [item.run] : []));
  const waiting = !includeManagement
    ? undefined
    : (waitingForSort ?? (await waitingSince(ctx, pageRuns)));
  const data = await buildDocumentSummaries(
    ctx,
    db,
    viewer,
    query,
    page,
    pageRuns,
    versionNos,
    waiting,
    related,
    refs,
  );
  return {
    data,
    meta: {
      total: items.length,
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
  existingRefs?: Map<string, ApprovalUserRef>,
): Promise<ApprovalDocumentSummary[]> {
  if (page.length === 0) return [];
  const [documents, refs, activity] = await Promise.all([
    listDocuments(
      db,
      page.map((item) =>
        'run' in item ? item.run.documentId : item.draft.document.id,
      ),
    ),
    existingRefs
      ? Promise.resolve(existingRefs)
      : userRefs(db, [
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
