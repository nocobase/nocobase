import { chunked } from '../../batches.js';
import type {
  DatabaseConnection,
  ExpressionBuilder,
  SelectQuery,
} from '@nocobase/db';
import { DEFAULT_OVERDUE_AFTER_HOURS } from '../../settings/config.js';
import { COLLECTIONS } from '../../../shared/names.js';
import type { FlowModel } from '../../compiler/index.js';
import { modelText } from '../../engine/engine.js';
import { type RunRow, type TaskRow } from '../../engine/rows.js';
import { allColumns } from '../fields.js';
import { userRefs } from '../users.js';
import type {
  ApprovalTaskView,
  ApprovalTaskListItem,
  ApprovalTaskGroup,
  ApprovalTaskGroups,
  TaskListQuery,
  TaskPage,
  TaskResult,
} from '../../../shared/views.js';
import {
  type Viewer,
  containsPattern,
  parseDocumentIdSearch,
  bigIntParam,
  fail,
  encodeToken,
  decodeToken,
} from './shared.js';
import type { ViewContext } from './context.js';
import { versionNo, page } from './presentation.js';
import { copyView, taskView } from './detail.js';
import { listDocuments, summaryOf } from './summary.js';

// ---------------------------------------------------------------------------------------------------------------
// Tasks (section 5).

export async function tasks(
  ctx: ViewContext,
  viewer: Viewer,
  query: TaskListQuery,
): Promise<TaskPage> {
  const db = ctx.db();
  const box = ctx.options.extensions?.boxes.get(query.box);
  if (box) {
    let tasks = db.query.selectFrom(COLLECTIONS.tasks + ' as t');
    if (query.q) {
      const pattern = containsPattern(db, query.q);
      tasks = tasks
        .innerJoin(COLLECTIONS.runs + ' as r', 'r.id', 't.runId')
        .where((eb) =>
          eb.fn.escapedLike(
            eb.fn.lower('r.title'),
            eb.fn.lower(eb.val(pattern)),
          ),
        );
      const hidden = await ctx.options.definitions.hiddenTitleVersions(
        query.approvalKey,
      );
      for (const ids of chunked(hidden))
        tasks = tasks.where('r.versionId', 'not in', ids.map(bigIntParam));
    }
    const page = await box.page({ tasks }, viewer, {
      ...query,
      cursor: query.pageToken,
    });
    const data = await taskItems(
      ctx,
      db,
      await tasksInOrder(ctx, db, page.taskIds),
      viewer.locale,
      box.managing ?? false,
    );
    return {
      data,
      meta: page.nextCursor ? { nextPageToken: page.nextCursor } : {},
    };
  }
  if (!['pending', 'done', 'cc'].includes(query.box))
    fail('FEATURE_UNAVAILABLE', 'Task box is not registered.');
  const matching = await boxTasks(ctx, db, viewer, query);
  if (query.page !== undefined) {
    const [count] = await matching
      .select((eb) => [eb.fn.countAll<number | string>().as('total')])
      .execute<{ total: number | string }>();
    const rows = await matching
      .selectAll('t')
      .orderBy('t.id', 'desc')
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize)
      .execute<TaskRow>();
    return {
      data: await taskItems(ctx, db, rows, viewer.locale, false),
      meta: {
        total: Number(count?.total ?? 0),
        page: query.page,
        pageSize: query.pageSize,
      },
    };
  }
  const before = decodeToken(query.pageToken);
  const rows = await (
    before ? matching.where('t.id', '<', bigIntParam(before)) : matching
  )
    .selectAll('t')
    .orderBy('t.id', 'desc')
    .limit(query.pageSize + 1)
    .execute<TaskRow>();
  const more = rows.length > query.pageSize;
  const shown = rows.slice(0, query.pageSize);
  const data = await taskItems(ctx, db, shown, viewer.locale, false);
  const last = shown[shown.length - 1];
  return {
    data,
    meta: more && last ? { nextPageToken: encodeToken(String(last.id)) } : {},
  };
}

async function tasksInOrder(
  ctx: ViewContext,
  db: DatabaseConnection,
  ids: readonly string[],
): Promise<TaskRow[]> {
  if (ids.length === 0) return [];
  const rows: TaskRow[] = [];
  for (const batch of chunked(ids)) {
    rows.push(
      ...(await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
        filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
        sort: (s) => s.field('id').desc(),
      })),
    );
  }
  const byId = new Map(rows.map((row) => [String(row.id), row]));
  return ctx.enrichTasks(
    db,
    ids
      .map((id) => byId.get(id))
      .filter((row): row is TaskRow => row !== undefined),
  );
}

/** The statuses each result of `box=done` covers; an extension's own statuses list under no result. */
const RESULT_STATUSES: Readonly<Record<TaskResult, readonly string[]>> = {
  approved: ['approved', 'done'],
  rejected: ['rejected'],
  returned: ['returned'],
};

/** A pending task is overdue once its assignee could work on it for `overdueAfterHours`. */
function overdueSince(ctx: ViewContext): Date {
  const hours = ctx.options.overdueAfterHours ?? DEFAULT_OVERDUE_AFTER_HOURS;
  return new Date(Date.now() - hours * 3_600_000);
}

/** `createdAt` narrows the scan through the assignee index; a task that waited its turn counts from its turn. */
const overdueTasks = (cutoff: Date) => (eb: ExpressionBuilder) =>
  eb.and([
    eb('t.createdAt', '<', cutoff),
    eb.or([
      eb('t.workStartedAt', 'is', null),
      eb('t.workStartedAt', '<', cutoff),
    ]),
  ]);

function isOverdue(task: TaskRow, cutoff: Date): boolean {
  return (
    task.status === 'pending' &&
    new Date(task.workStartedAt ?? task.createdAt) < cutoff
  );
}

/** The viewer's tasks in one of the center's own boxes under the query's filters. */
async function boxTasks(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: TaskListQuery,
): Promise<SelectQuery> {
  let qb = db.query
    .selectFrom(`${COLLECTIONS.tasks} as t`)
    .where('t.assigneeId', '=', viewer.id);
  switch (query.box) {
    case 'pending':
      qb = qb.where('t.status', '=', 'pending');
      if (query.overdue) qb = qb.where(overdueTasks(overdueSince(ctx)));
      break;
    case 'done':
      qb = qb
        .where(
          't.status',
          'in',
          query.result ? RESULT_STATUSES[query.result] : ctx.acted(),
        )
        .where('t.kind', '!=', 'cc');
      break;
    case 'cc':
      qb = qb.where('t.kind', '=', 'cc');
      if (query.read !== undefined)
        qb = qb.where('t.status', '=', query.read ? 'read' : 'unread');
      break;
    default:
      fail('FEATURE_UNAVAILABLE', 'Task box is not registered.');
  }
  if (query.approvalKey) qb = qb.where('t.approvalKey', '=', query.approvalKey);
  if (query.q) {
    const pattern = containsPattern(db, query.q);
    const documentId = parseDocumentIdSearch(query.q);
    qb = qb
      .innerJoin(`${COLLECTIONS.runs} as r`, 'r.id', 't.runId')
      .where((eb) => {
        const title = eb.fn.escapedLike(
          eb.fn.lower('r.title'),
          eb.fn.lower(eb.val(pattern)),
        );
        return documentId === undefined
          ? title
          : eb.or([title, eb('r.documentId', '=', bigIntParam(documentId))]);
      });
    const hidden = await ctx.options.definitions.hiddenTitleVersions(
      query.approvalKey,
    );
    for (const ids of chunked(hidden))
      qb = qb.where('r.versionId', 'not in', ids.map(bigIntParam));
  }
  return qb;
}

/**
 * What the viewer may decide on a pending task without opening its document. A step that asks for a value, and a task an
 * extension handles in its own way, need the document page.
 */
function batchView(
  ctx: ViewContext,
  model: FlowModel,
  task: TaskRow,
  run: RunRow,
): ApprovalTaskListItem['batch'] {
  const node = model.places.get(task.nodeKey)?.node;
  if (
    task.status !== 'pending' ||
    run.status !== 'running' ||
    node?.type !== 'approve' ||
    [...model.columnFields(task.nodeKey).values()].includes('req') ||
    ctx.options.extensions?.actionViews.task?.(task, node, false)?.exclusive
  )
    return undefined;
  return {
    revision: run.revision,
    actions: [
      'approve',
      ...(node.actions.reject ? (['reject'] as const) : []),
      ...(node.actions.return.includes('applicant')
        ? (['return'] as const)
        : []),
    ],
    ...(node.actions.approveNeedsComment ? { approveNeedsComment: true } : {}),
  };
}

async function taskItems(
  ctx: ViewContext,
  db: DatabaseConnection,
  rawTasks: readonly TaskRow[],
  locale?: string,
  managing = false,
): Promise<ApprovalTaskListItem[]> {
  if (rawTasks.length === 0) return [];
  const tasks = await ctx.enrichTasks(db, rawTasks);
  const runIds = [...new Set(tasks.map((task) => String(task.runId)))];
  const runs = await db.repository<RunRow>(COLLECTIONS.runs).findMany({
    filter: (f) => f.or(runIds.map((id) => f.number('id').eq(id))),
  });
  const runById = new Map(runs.map((run) => [String(run.id), run]));
  const documents = await listDocuments(
    db,
    runs.map((run) => run.documentId),
  );
  // One indexed, page-bounded lookup for transfers. Preserve the original task's identity and permissions.
  const transferred = tasks.filter((task) => task.status === 'transferred');
  const recipients = new Map<string, string>();
  if (transferred.length) {
    const rows = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
      select: (s) => s.fields('fromTaskId', 'assigneeId'),
      filter: (f) =>
        f.or(
          transferred.map((task) =>
            f.and([
              f.number('runId').eq(task.runId),
              f.number('nodeRunId').eq(task.nodeRunId),
              f.number('fromTaskId').eq(task.id),
            ]),
          ),
        ),
    });
    for (const row of rows)
      if (row.assigneeId)
        recipients.set(String(row.fromTaskId), row.assigneeId);
  }
  const refs = await userRefs(db, [
    ...recipients.values(),
    ...runs.map((run) => run.initiatorId),
    ...tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
  ]);
  const models = new Map<string, FlowModel>();
  const versionNos = new Map<string, number>();
  const items: ApprovalTaskListItem[] = [];
  const cutoff = overdueSince(ctx);
  for (const task of tasks) {
    const run = runById.get(String(task.runId));
    if (!run) continue;
    const versionId = String(run.versionId);
    let model = models.get(versionId);
    if (!model) {
      model = await ctx.options.definitions.model(run.versionId);
      models.set(versionId, model);
      versionNos.set(versionId, await versionNo(ctx, run.versionId));
    }
    const copy = copyView(model, task, run.seq, locale);
    const batch = managing ? undefined : batchView(ctx, model, task, run);
    const recipient = recipients.get(String(task.id));
    const transferredTo = recipient && refs.get(recipient);
    items.push({
      ...(transferredTo ? { transferredTo } : {}),
      ...(copy ? { copy } : {}),
      ...(batch ? { batch } : {}),
      ...(isOverdue(task, cutoff) ? { overdue: true } : {}),
      task: taskView(ctx, model, task, refs, locale),
      document: summaryOf(
        ctx,
        run,
        documents.get(String(run.documentId)),
        model,
        refs,
        versionNos.get(versionId)!,
        managing ? allColumns(model) : [task.nodeKey],
        locale,
      ),
      ui:
        task.status === 'pending' || task.status === 'waiting'
          ? await page(ctx, models.get(versionId)!, task.nodeKey)
          : null,
    });
  }
  return items;
}

/** My documents waiting for my changes, and the drafts a plugin sent me to submit; a draft of my own waits for nobody. */
function awaitingApplicant(db: DatabaseConnection, viewer: Viewer) {
  return (
    db.query
      .selectFrom(COLLECTIONS.documents + ' as d')
      // Match draftPage's ready version requirement without excluding returned documents.
      .leftJoin(COLLECTIONS.flows + ' as f', 'f.key', 'd.approvalKey')
      .leftJoin(COLLECTIONS.versions + ' as v', 'v.id', 'f.currentVersionId')
      .where('d.applicantId', '=', viewer.id)
      .where((eb) =>
        eb.or([
          eb('d.status', '=', 'returned'),
          eb.and([
            eb('d.status', '=', 'draft'),
            eb('d.pluginSource', 'is not', null),
            eb('v.state', '=', 'ready'),
          ]),
        ]),
      )
      .select((eb) => [eb.fn.countAll<number | string>().as('total')])
  );
}

/**
 * The header badge: my pending tasks, my documents waiting for my changes, my unread copies, and for an administrator
 * the tasks waiting for one.
 */
export async function counts(
  ctx: ViewContext,
  viewer: Viewer,
): Promise<{
  pending: number;
  toRevise: number;
  ccUnread: number;
  unassigned?: number;
}> {
  const db = ctx.db();
  const tasks = db.repository<TaskRow>(COLLECTIONS.tasks);
  const pending = await tasks.count({
    filter: { assigneeId: viewer.id, status: 'pending' },
  });
  const [count] = await awaitingApplicant(db, viewer).execute<{
    total: number | string;
  }>();
  const toRevise = Number(count.total);
  const ccUnread = await tasks.count({
    filter: { assigneeId: viewer.id, kind: 'cc', status: 'unread' },
  });
  const badges: Record<string, number> = {};
  for (const provider of ctx.options.extensions?.boxes.values() ?? []) {
    if (provider.badges)
      Object.assign(
        badges,
        await provider.badges(
          { tasks: db.query.selectFrom(COLLECTIONS.tasks + ' as t') },
          viewer,
        ),
      );
  }
  return { pending, toRevise, ccUnread, ...badges };
}

type GroupCounts = Omit<ApprovalTaskGroup, 'approvalKey' | 'name' | 'icon'>;

/**
 * The todo center's navigation: for each source, the approvals it holds, with what is active and what needs the viewer
 * first. One grouped query per source, read when the center opens and again when the header counts change.
 */
export async function taskGroups(
  ctx: ViewContext,
  viewer: Viewer,
): Promise<ApprovalTaskGroups> {
  const db = ctx.db();
  const mine = () =>
    db.query
      .selectFrom(COLLECTIONS.tasks + ' as t')
      .where('t.assigneeId', '=', viewer.id);
  const byKey = async (tasks: SelectQuery): Promise<Map<string, number>> =>
    new Map(
      (
        await tasks
          .select((eb) => [
            't.approvalKey as approvalKey',
            eb.fn.countAll<number | string>().as('total'),
          ])
          .groupBy('t.approvalKey')
          .execute<{ approvalKey: string; total: number | string }>()
      ).map((row) => [row.approvalKey, Number(row.total)]),
    );

  const pending = await byKey(mine().where('t.status', '=', 'pending'));
  const overdue = pending.size
    ? await byKey(
        mine()
          .where('t.status', '=', 'pending')
          .where(overdueTasks(overdueSince(ctx))),
      )
    : new Map<string, number>();
  // Handled tasks and read copies name their approvals only: archived items are never counted.
  const handled = await mine()
    .where('t.status', 'in', ctx.acted())
    .where('t.kind', '!=', 'cc')
    .select('t.approvalKey as approvalKey')
    .distinct()
    .execute<{ approvalKey: string }>();
  const copied = await mine()
    .where('t.kind', '=', 'cc')
    .select('t.approvalKey as approvalKey')
    .distinct()
    .execute<{ approvalKey: string }>();
  const unread = copied.length
    ? await byKey(
        mine().where('t.status', '=', 'unread').where('t.kind', '=', 'cc'),
      )
    : new Map<string, number>();
  const started = await db.query
    .selectFrom(COLLECTIONS.documents + ' as d')
    .where('d.applicantId', '=', viewer.id)
    .select('d.approvalKey as approvalKey')
    .distinct()
    .execute<{ approvalKey: string }>();
  const open = started.length
    ? await db.query
        .selectFrom(COLLECTIONS.documents + ' as d')
        .where('d.applicantId', '=', viewer.id)
        .where('d.status', 'in', ['running', 'returned', 'draft'])
        .select((eb) => [
          'd.approvalKey as approvalKey',
          'd.status as status',
          'd.pluginSource as pluginSource',
          eb.fn.countAll<number | string>().as('total'),
        ])
        .groupBy(['d.approvalKey', 'd.status', 'd.pluginSource'])
        .execute<{
          approvalKey: string;
          status: string;
          pluginSource: string | null;
          total: number | string;
        }>()
    : [];
  const boxes: Record<string, ReadonlyMap<string, GroupCounts>> = {
    pending: new Map(
      [...pending].map(([key, count]) => [
        key,
        { count, alert: overdue.get(key) ?? 0 },
      ]),
    ),
    done: new Map(handled.map((row) => [row.approvalKey, { count: 0 }])),
    cc: new Map(
      copied.map((row) => [
        row.approvalKey,
        { count: unread.get(row.approvalKey) ?? 0 },
      ]),
    ),
  };
  for (const provider of ctx.options.extensions?.boxes.values() ?? []) {
    if (provider.groups)
      boxes[provider.box] = new Map(
        Object.entries(
          await provider.groups(
            { tasks: db.query.selectFrom(COLLECTIONS.tasks + ' as t') },
            viewer,
          ),
        ),
      );
    else if (provider.box === 'unassigned' && viewer.canManage)
      boxes[provider.box] = new Map(
        [
          ...(await byKey(
            db.query
              .selectFrom(COLLECTIONS.tasks + ' as t')
              .where('t.status', '=', 'unassigned'),
          )),
        ].map(([key, count]) => [key, { count }]),
      );
  }

  const models = await ctx.currentModels(
    new Set([
      ...started.map((row) => row.approvalKey),
      ...Object.values(boxes).flatMap((counts) => [...counts.keys()]),
    ]),
  );
  boxes['mine'] = new Map(
    started.map(({ approvalKey }) => {
      let running = 0;
      let waiting = 0;
      let drafts = 0;
      for (const row of open) {
        if (row.approvalKey !== approvalKey) continue;
        const total = Number(row.total);
        if (row.status === 'running') running += total;
        else if (row.status === 'returned') waiting += total;
        // A draft whose approval has no usable version opens nowhere, so the lists leave it out as well.
        else if (models.has(approvalKey)) {
          drafts += total;
          if (row.pluginSource !== null) waiting += total;
        }
      }
      return [
        approvalKey,
        { count: running + waiting, alert: waiting, drafts },
      ];
    }),
  );
  const groups = (
    counts: ReadonlyMap<string, GroupCounts>,
  ): ApprovalTaskGroup[] =>
    [...counts]
      .map(([approvalKey, numbers]) => {
        const model = models.get(approvalKey);
        return {
          approvalKey,
          name: model
            ? modelText(model, model.approval.name, viewer.locale)
            : approvalKey,
          icon: model?.approval.icon ?? 'file-check',
          ...numbers,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, viewer.locale));
  return Object.fromEntries(
    Object.entries(boxes).map(([box, counts]) => [box, groups(counts)]),
  ) as unknown as ApprovalTaskGroups;
}

/** Whether the viewer has a task to act on, which is what lets them pick someone to transfer or add it to. */
export async function hasOpenTask(
  ctx: ViewContext,
  viewer: Viewer,
): Promise<boolean> {
  return (
    (await ctx
      .db()
      .repository<TaskRow>(COLLECTIONS.tasks)
      .count({
        filter: (f) =>
          f.and([
            f.or([
              f.and([
                f.string('assigneeId').eq(viewer.id),
                f.or([
                  f.string('status').eq('pending'),
                  f.string('status').eq('waiting'),
                ]),
              ]),
            ]),
          ]),
      })) > 0
  );
}

/** The task after `taskId` in my pending list, for "handle the next one". */
export async function nextPending(
  ctx: ViewContext,
  viewer: Viewer,
  taskId: string,
): Promise<{ taskId: string; documentId: string } | null> {
  const db = ctx.db();
  const [next] = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
    filter: (f) =>
      f.and([
        f.string('assigneeId').eq(viewer.id),
        f.string('status').eq('pending'),
        f.number('id').ne(taskId),
      ]),
    sort: (s) => s.field('id').desc(),
    limit: 1,
  });
  if (!next) return null;
  const run = await db
    .repository<RunRow>(COLLECTIONS.runs)
    .findOne({ filter: { id: next.runId } });
  return run
    ? {
        taskId: String(next.id),
        documentId: String(run.documentId),
      }
    : null;
}

/** One task as its list shows it, for the result of an action on it. */
export async function task(
  ctx: ViewContext,
  taskId: string,
  locale?: string,
): Promise<ApprovalTaskView> {
  const db = ctx.db();
  const task = await db
    .repository<TaskRow>(COLLECTIONS.tasks)
    .findOne({ filter: { id: taskId } });
  if (!task) fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
  const run = await db
    .repository<RunRow>(COLLECTIONS.runs)
    .findOne({ filter: { id: task.runId } });
  const model = run
    ? await ctx.options.definitions.model(run.versionId)
    : undefined;
  const refs = await userRefs(db, [task.assigneeId, task.seat?.ownerId]);
  return taskView(ctx, model, task, refs, locale);
}
