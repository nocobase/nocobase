import { chunked, QUERY_BATCH_SIZE } from '../../batches.js';
import type { JsonObject } from '@nocobase/lifecycle';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { DocumentFields } from '../lifecycle.js';
import type { FlowModel } from '../../compiler/index.js';
import {
  visibleTitle,
  visibleReference,
  modelText,
} from '../../engine/engine.js';
import {
  PARTICIPANT_EVENTS,
  type EventRow,
  type NodeRunRow,
  type TaskRow,
} from '../../engine/rows.js';
import { visibleValues, type VisibleAccess } from '../fields.js';
import { userRefs } from '../users.js';
import type { AssigneeTrace } from '../../engine/types.js';
import type {
  ApprovalAssigneeTrace,
  ApprovalProgress,
  ApprovalEventView,
  DocumentListQuery,
  CursorPage,
} from '../../../shared/views.js';
import {
  type Id,
  type Row,
  type ListDraft,
  LIST_RUN_FIELDS,
  type ListRun,
  type Viewer,
  iso,
  idOf,
  encodeToken,
  decodeToken,
} from './shared.js';
import type { ViewContext } from './context.js';
import { nodeName } from './presentation.js';

/** How many of the people a condition found the record names; the rest are counted. */
const TRACED_PEOPLE = 20;

/** How a `resolve` event's conditions found their people; events written before this was kept have none. */
function tracesOf(payload: Row): readonly AssigneeTrace[] {
  const traces = payload['traces'];
  return Array.isArray(traces) ? (traces as AssigneeTrace[]) : [];
}

/** The timeline: every run's events in order. */
export async function events(
  ctx: ViewContext,
  documentId: string,
  viewer: Viewer,
  page: { readonly pageSize: number; readonly pageToken?: string },
): Promise<CursorPage<ApprovalEventView>> {
  const db = ctx.db();
  const document = await ctx.visibleDocument(db, documentId, viewer);
  const runs = await ctx.runsOf(db, documentId);
  const identity = await ctx.identity(document, runs, viewer, db);
  if (runs.length === 0) return { data: [], meta: {} };
  const after = decodeToken(page.pageToken);
  const events = ctx.options.extensions?.events;
  // Removed extensions may have written manager-only events. Filter before pagination.
  const visible = new Set<string>(PARTICIPANT_EVENTS);
  visible.add('resolve');
  for (const [name, policy] of events ?? []) {
    if (policy.managersOnly) visible.delete(name);
    else visible.add(name);
  }
  const rows = await db.repository<EventRow>(COLLECTIONS.events).findMany({
    filter: (f) =>
      f.and([
        f.or(runs.map((run) => f.number('runId').eq(run.id))),
        ...(viewer.canManage
          ? []
          : [
              f.or(
                Array.from(visible, (action) => f.string('action').eq(action)),
              ),
            ]),
        // A database may still contain external effects after the plugin has been removed.
        ...(ctx.options.extensions?.events.has('hook_outbox')
          ? []
          : [f.string('action').ne('hook_outbox')]),
        ...(after ? [f.number('id').gt(after)] : []),
      ]),
    sort: (s) => s.field('id').asc(),
    limit: page.pageSize + 1,
  });
  const more = rows.length > page.pageSize;
  const shown = rows.slice(0, page.pageSize);
  const payloads = shown.map((row) => JSON.parse(row.data) as Row);
  const namesPeople = (action: string) =>
    action === 'transfer' || events?.get(action)?.parties;
  const signingActions = new Set([
    'approve',
    'reject',
    'done',
    'return',
    ...[...(events ?? [])].flatMap(([action, spec]) =>
      spec.signature ? [action] : [],
    ),
  ]);
  const signedRuns = [
    ...new Set(
      shown
        .filter(
          (row) =>
            row.taskId != null && row.actorId && signingActions.has(row.action),
        )
        .map((row) => String(row.runId)),
    ),
  ];
  const seats = signedRuns.length
    ? await ctx.enrichTasks(
        db,
        await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
          filter: (f) => f.or(signedRuns.map((id) => f.number('runId').eq(id))),
          select: (select) => select.fields('id', 'assigneeId', 'fromTaskId'),
        }),
      )
    : [];
  const seatById = new Map(seats.map((task) => [String(task.id), task]));
  const originalByTask = new Map<string, string | null>();
  const originalOf = (taskId: Id | null): string | null => {
    const chain: string[] = [];
    let original: string | null = null;
    let current = taskId === null ? undefined : seatById.get(String(taskId));
    while (current) {
      const key = String(current.id);
      if (originalByTask.has(key)) {
        original = originalByTask.get(key) ?? null;
        break;
      }
      chain.push(key);
      original = current.seat?.ownerId ?? current.assigneeId;
      // Replacements refer to older tasks; a missing predecessor leaves the oldest known assignee.
      const previous = current.fromTaskId;
      if (previous == null || BigInt(previous) >= BigInt(current.id)) break;
      current = seatById.get(String(previous));
    }
    for (const key of chain) originalByTask.set(key, original);
    return original;
  };
  const originals = shown.map((row) =>
    row.actorId && signingActions.has(row.action)
      ? originalOf(row.taskId)
      : null,
  );
  const refs = await userRefs(
    db,
    shown.flatMap((row, index) => {
      const payload = payloads[index];
      const owner = payload['onBehalfOf'];
      return [
        row.actorId,
        originals[index],
        typeof owner === 'string' ? owner : null,
        ...tracesOf(payload).flatMap(({ steps, userIds }) => [
          ...userIds,
          ...steps.flatMap((step) => step.userIds ?? []),
        ]),
        ...(namesPeople(row.action)
          ? [payload['from'], payload['to']].filter(
              (id): id is string => typeof id === 'string',
            )
          : []),
      ];
    }),
  );
  // Only allowed events in the requested page reach the presenter.
  for (const [action, spec] of events ?? []) {
    if (!spec.present) continue;
    const page = payloads.filter((_, index) => shown[index].action === action);
    if (page.length)
      await spec.present(db, documentId, !!viewer.canManage, page);
  }
  const visits = await visitViews(ctx, db, runs, shown, payloads, viewer);
  const people = (ids: readonly string[]) =>
    ids.map((id) => ({ id, name: refs.get(id)?.nickname ?? id }));
  const runById = new Map(runs.map((run) => [String(run.id), run]));
  const models = new Map<string, FlowModel>();
  const accessByVersion = new Map<string, ReadonlyMap<string, VisibleAccess>>();
  const data: ApprovalEventView[] = [];
  for (const [index, row] of shown.entries()) {
    const run = runById.get(String(row.runId))!;
    const versionId = String(run.versionId);
    let model = models.get(versionId);
    if (!model) {
      model = await ctx.options.definitions.model(run.versionId);
      models.set(versionId, model);
    }
    const eventData = payloads[index];
    delete eventData['templateRef'];
    const changes = eventData['changes'];
    const snapshot = row.action === 'submit' || row.action === 'resubmit';
    const diff =
      changes && typeof changes === 'object' && !Array.isArray(changes);
    if (snapshot || diff || row.action === 'resolve') {
      let access = accessByVersion.get(versionId);
      if (!access) {
        const myOpen = identity.tasks.filter(
          (task) =>
            String(task.runId) === String(document.runId) &&
            task.assigneeId === viewer.id &&
            task.status === 'pending',
        );
        access = ctx.access(model, document.status, identity, myOpen);
        accessByVersion.set(versionId, access);
      }
      if (row.action === 'resolve') {
        const own =
          viewer.canManage ||
          (!viewer.scopedKey && viewer.id === document.applicantId);
        const hidden =
          (!own && eventData['subjectId']) ||
          Object.keys(eventData['variables'] ?? {}).some((path) =>
            path.startsWith('values.') ? !access.has(path.split('.')[1]) : !own,
          );
        if (hidden)
          for (const key of Object.keys(eventData))
            if (key !== 'attempt') delete eventData[key];
        const traces = tracesOf(eventData);
        if (traces.length)
          eventData['traces'] = traces.map(
            ({ condition, steps, userIds }): ApprovalAssigneeTrace => ({
              condition,
              steps: steps.map(({ label, note, userIds: passed }) => ({
                label,
                ...(note ? { note } : {}),
                ...(passed ? { users: people(passed) } : {}),
              })),
              users: people(userIds.slice(0, TRACED_PEOPLE)),
              total: userIds.length,
            }),
          );
      }
      if (snapshot)
        eventData['initialValues'] = visibleValues(
          JSON.parse(run.initialData) as Row,
          access,
        );
      if (diff)
        eventData['changes'] = Object.fromEntries(
          Object.entries(changes).filter(([field]) => access.has(field)),
        );
    }
    // The people a seat change names, for the timeline to show them by name.
    if (namesPeople(row.action))
      for (const party of ['from', 'to'] as const) {
        const id = eventData[party];
        if (typeof id === 'string')
          eventData[`${party}User`] = refs.get(id) ?? { id, nickname: id };
      }
    const actor = row.actorId ? (refs.get(row.actorId) ?? null) : null;
    const onBehalfOf =
      typeof eventData['onBehalfOf'] === 'string'
        ? (refs.get(eventData['onBehalfOf']) ?? null)
        : null;
    const signer = signingActions.has(row.action) ? actor : null;
    const originalId = originals[index];
    const originalAssignee = originalId
      ? (refs.get(originalId) ?? null)
      : (onBehalfOf ?? signer);
    data.push({
      id: String(row.id),
      runId: String(row.runId),
      runSeq: run.seq,
      nodeKey: row.nodeKey,
      nodeName: row.nodeKey
        ? nodeName(model, row.nodeKey, viewer.locale)
        : null,
      taskId: idOf(row.taskId) ?? null,
      actor,
      onBehalfOf,
      originalAssignee,
      signer,
      viaAgent: row.automated === true,
      action: row.action,
      data: eventData,
      ...(row.action === 'extension' && visits.has(eventData['nodeRunId'])
        ? { pluginView: visits.get(eventData['nodeRunId']) }
        : {}),
      at: iso(row.at)!,
    });
  }
  const last = shown[shown.length - 1];
  return {
    data,
    meta: more && last ? { nextPageToken: encodeToken(String(last.id)) } : {},
  };
}

/** The plugin's view of each visit the page's events belong to, so an earlier visit or round keeps its own. */
async function visitViews(
  ctx: ViewContext,
  db: DatabaseConnection,
  runs: readonly ListRun[],
  shown: readonly EventRow[],
  payloads: readonly Row[],
  viewer: Viewer,
): Promise<ReadonlyMap<unknown, unknown>> {
  const views = new Map<unknown, unknown>();
  const ids = new Set(
    payloads.flatMap(({ nodeRunId }, index) =>
      shown[index].action === 'extension' && typeof nodeRunId === 'string'
        ? [nodeRunId]
        : [],
    ),
  );
  if (!ids.size) return views;
  const nodeRuns = await db
    .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
    .findMany({
      filter: (f) =>
        f.and([
          f.or([...ids].map((id) => f.number('id').eq(id))),
          f.or(runs.map((run) => f.number('runId').eq(run.id))),
        ]),
    });
  for (const nodeRun of nodeRuns) {
    const plugin = nodeRun.ext?.missingAtEntry
      ? undefined
      : ctx.options.extensions?.nodeTypes.get(nodeRun.nodeType);
    if (plugin?.view)
      views.set(String(nodeRun.id), await plugin.view(nodeRun, viewer));
  }
  return views;
}

async function referencedDocuments(
  ctx: ViewContext,
  db: DatabaseConnection,
  refKey: string,
  scope?: {
    approvalKey?: string | undefined;
    applicantId?: string | undefined;
    before?: Id | undefined;
  },
) {
  const documents = await db
    .repository<ListDraft & Pick<DocumentFields, 'versionId' | 'data'>>(
      COLLECTIONS.documents,
    )
    .findMany({
      filter: (f) =>
        f.and([
          f.string('refKey').eq(refKey),
          f.string('status').ne('draft'),
          ...(scope?.approvalKey
            ? [f.string('approvalKey').eq(scope.approvalKey)]
            : []),
          ...(scope?.before !== undefined
            ? [f.number('id').lt(scope.before)]
            : []),
          ...(scope?.applicantId
            ? [f.string('applicantId').eq(scope.applicantId)]
            : []),
        ]),
      ...(scope ? { limit: QUERY_BATCH_SIZE } : {}),
      sort: (s) =>
        scope
          ? s.field('id').desc()
          : [s.field('createdAt').desc(), s.field('id').desc()],
      select: (s) =>
        s.fields(
          'id',
          'refKey',
          'versionId',
          'data',
          'approvalKey',
          'title',
          'localizedTitles',
          'applicantId',
          'status',
          'runId',
        ),
    });
  // External record identifiers can be case-sensitive even on a case-insensitive database.
  const exact = documents.filter((document) => document.refKey === refKey);
  const ids = [
    ...new Set(
      exact.flatMap((d) => (d.versionId === null ? [] : [d.versionId])),
    ),
  ];
  const models = new Map<string, FlowModel>();
  for (const batch of chunked(ids)) {
    for (const [id, model] of await ctx.options.definitions.models(batch))
      models.set(id, model);
  }
  const result: (ListDraft & { model: FlowModel })[] = [];
  for (const document of exact) {
    const model = models.get(String(document.versionId));
    if (
      !model ||
      !visibleReference(model, refKey, JSON.parse(document.data) as JsonObject)
    )
      continue;
    const { data: _data, ...summary } = document;
    result.push({
      ...summary,
      model,
      title: visibleTitle(model, document, document.id),
    });
  }
  return {
    documents: result,
    before:
      documents.length === QUERY_BATCH_SIZE ? documents.at(-1)?.id : undefined,
  };
}

/** The business caller authorizes the external record before asking for this progress view (D21). */
export async function listSummaryByRefKey(
  ctx: ViewContext,
  refKey: string,
): Promise<ApprovalProgress[]> {
  const db = ctx.db();
  const { documents } = await referencedDocuments(ctx, db, refKey);
  const runs = await referencedRuns(db, documents, false);
  const byDocument = new Map(runs.map((run) => [String(run.documentId), run]));
  const refs = await userRefs(
    db,
    documents.map((document) => document.applicantId),
  );
  const result: ApprovalProgress[] = [];
  for (const document of documents) {
    const run = byDocument.get(String(document.id));
    const { model } = document;
    result.push({
      id: String(document.id),
      approvalKey: document.approvalKey,
      name: modelText(model, model.approval.name),
      title: document.title,
      status: document.status,
      initiator: refs.get(document.applicantId) ?? null,
      currentNodeKey: run?.currentNodeKey ?? null,
      currentNodeName: run?.currentNodeKey
        ? nodeName(model, run.currentNodeKey)
        : null,
      startedAt: iso(run?.startedAt),
      endedAt: iso(run?.endedAt),
    });
  }
  return result;
}

async function referencedRuns(
  db: DatabaseConnection,
  documents: readonly ListDraft[],
  history: boolean,
): Promise<ListRun[]> {
  const ids = documents
    .filter((document) => document.runId !== null)
    .map((document) => document.id);
  const rows: ListRun[] = [];
  // Keep queries within database expression and parameter limits.
  for (let i = 0; i < ids.length; i += 250) {
    rows.push(
      ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
        filter: (f) =>
          f.and([
            f.or(
              ids.slice(i, i + 250).map((id) => f.number('documentId').eq(id)),
            ),
            ...(history ? [] : [f.boolean('latest').isTrue()]),
          ]),
        select: (s) => s.fields(...LIST_RUN_FIELDS),
      })),
    );
  }
  return rows;
}

export async function relatedDocuments(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: DocumentListQuery & { refKey: string },
  before?: Id,
): Promise<{
  next: Id | undefined;
  documents: (ListDraft & { model: FlowModel })[];
  runs: ListRun[];
  columns: Map<string, Set<string>>;
}> {
  const { documents: candidates, before: next } = await referencedDocuments(
    ctx,
    db,
    query.refKey,
    {
      approvalKey: query.approvalKey,
      applicantId: query.mine ? viewer.id : undefined,
      before,
    },
  );
  const participantOnly = !query.mine && !viewer.canView;
  const runs = await referencedRuns(db, candidates, participantOnly);
  const columns = new Map<string, Set<string>>();
  if (participantOnly) {
    const docsByRun = new Map(
      runs.map((run) => [String(run.id), String(run.documentId)]),
    );
    for (let i = 0; i < runs.length; i += 250) {
      const tasks = await ctx.tasksOf(
        db,
        runs.slice(i, i + 250).map((run) => run.id),
        viewer.id,
        true,
      );
      for (const task of tasks) {
        const id = docsByRun.get(String(task.runId))!;
        const visible = columns.get(id) ?? new Set<string>();
        visible.add(task.nodeKey);
        columns.set(id, visible);
      }
    }
  }
  const documents = candidates.filter(
    (row) =>
      !participantOnly ||
      row.applicantId === viewer.id ||
      columns.has(String(row.id)),
  );
  const allowed = new Set(documents.map((row) => String(row.id)));
  return {
    next,
    documents,
    runs: runs.filter(
      (run) => run.latest && allowed.has(String(run.documentId)),
    ),
    columns,
  };
}
