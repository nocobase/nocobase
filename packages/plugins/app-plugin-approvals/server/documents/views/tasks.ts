import { chunked } from '../../batches.js';
import type {
  DatabaseConnection,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';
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
  CursorPage,
} from '../../../shared/views.js';
import {
  type Id,
  type Viewer,
  containsPattern,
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
): Promise<CursorPage<ApprovalTaskListItem>> {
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
  const before = decodeToken(query.pageToken);
  const rows = query.q
    ? await searchTasks(ctx, db, viewer, query, before)
    : await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
        filter: (f) =>
          f.and([
            ...boxFilter(ctx, f, viewer, query),
            ...(query.approvalKey
              ? [f.string('approvalKey').eq(query.approvalKey)]
              : []),
            ...(before ? [f.number('id').lt(before)] : []),
          ]),
        sort: (s) => s.field('id').desc(),
        limit: query.pageSize + 1,
      });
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

async function searchTasks(
  ctx: ViewContext,
  db: DatabaseConnection,
  viewer: Viewer,
  query: TaskListQuery,
  before: string | undefined,
): Promise<TaskRow[]> {
  const hidden = await ctx.options.definitions.hiddenTitleVersions(
    query.approvalKey,
  );
  const pattern = containsPattern(db, query.q ?? '');
  let qb = db.query
    .selectFrom(`${COLLECTIONS.tasks} as t`)
    .innerJoin(`${COLLECTIONS.runs} as r`, 'r.id', 't.runId')
    .select('t.id as id')
    .where((eb) =>
      eb.fn.escapedLike(eb.fn.lower('r.title'), eb.fn.lower(eb.val(pattern))),
    );

  for (const ids of chunked(hidden))
    qb = qb.where('r.versionId', 'not in', ids.map(bigIntParam));
  switch (query.box) {
    case 'pending':
      qb = qb
        .where('t.assigneeId', '=', viewer.id)
        .where('t.status', '=', 'pending');
      break;
    case 'done':
      qb = qb
        .where('t.assigneeId', '=', viewer.id)
        .where('t.status', 'in', ctx.acted())
        .where('t.kind', '!=', 'cc');
      break;
    case 'cc':
      qb = qb.where('t.assigneeId', '=', viewer.id).where('t.kind', '=', 'cc');
      if (query.read === false) qb = qb.where('t.status', '=', 'unread');
      else if (query.read === true) qb = qb.where('t.status', '=', 'read');
      break;
    default:
      fail('FEATURE_UNAVAILABLE', 'Task box is not registered.');
  }
  if (query.approvalKey) qb = qb.where('t.approvalKey', '=', query.approvalKey);
  if (before) {
    qb = qb.where('t.id', '<', bigIntParam(before));
  }

  const candidates = await qb
    .orderBy('t.id', 'desc')
    .limit(query.pageSize + 1)
    .execute<{ id: Id }>();
  return tasksInOrder(
    ctx,
    db,
    candidates.map((row) => String(row.id)),
  );
}

function boxFilter(
  ctx: ViewContext,
  f: FilterBuilder<TaskRow>,
  viewer: Viewer,
  query: TaskListQuery,
): FilterNode[] {
  const mine = f.string('assigneeId').eq(viewer.id);
  switch (query.box) {
    case 'pending':
      return [mine, f.string('status').eq('pending')];
    case 'done':
      return [
        mine,
        f.or(ctx.acted().map((status) => f.string('status').eq(status))),
        f.string('kind').ne('cc'),
      ];
    case 'cc':
      return [
        mine,
        f.string('kind').eq('cc'),
        ...(query.read === false
          ? [f.string('status').eq('unread')]
          : query.read === true
            ? [f.string('status').eq('read')]
            : []),
      ];
    default:
      return [f.number('id').eq(-1)];
  }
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
    const recipient = recipients.get(String(task.id));
    const transferredTo = recipient && refs.get(recipient);
    items.push({
      ...(transferredTo ? { transferredTo } : {}),
      ...(copy ? { copy } : {}),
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
  for (const count of ctx.options.extensions?.counts ?? [])
    Object.assign(badges, await count(db, viewer));
  return { pending, toRevise, ccUnread, ...badges };
}

/**
 * The todo center's navigation: for each source, the approvals it holds, with what still needs the viewer. One
 * grouped count per source, read when the center opens.
 */
export async function taskGroups(
  ctx: ViewContext,
  viewer: Viewer,
): Promise<ApprovalTaskGroups> {
  const db = ctx.db();
  const tasks = db.repository<TaskRow>(COLLECTIONS.tasks);
  const byKey = async (
    filter: (f: FilterBuilder<TaskRow>) => FilterNode,
    counted?: (status: string) => boolean,
  ): Promise<Map<string, number>> => {
    const rows = await tasks.groupBy({
      by: ['approvalKey', 'status'],
      filter,
      aggregate: (a) => ({ total: a.count() }),
    });
    const counts = new Map<string, number>();
    for (const row of rows)
      counts.set(
        row.approvalKey,
        (counts.get(row.approvalKey) ?? 0) +
          (counted?.(row.status) ? Number(row.total) : 0),
      );
    return counts;
  };
  const mine = (f: FilterBuilder<TaskRow>) =>
    f.string('assigneeId').eq(viewer.id);
  const pending = await byKey(
    (f) => f.and([mine(f), f.string('status').eq('pending')]),
    () => true,
  );
  // My documents waiting for my changes are listed with my tasks, but are none.
  for (const row of await awaitingApplicant(db, viewer)
    .select('d.approvalKey as approvalKey')
    .groupBy('d.approvalKey')
    .execute<{ approvalKey: string; total: string | number }>())
    pending.set(
      row.approvalKey,
      (pending.get(row.approvalKey) ?? 0) + Number(row.total),
    );
  const done = await byKey((f) =>
    f.and([
      mine(f),
      f.or(ctx.acted().map((status) => f.string('status').eq(status))),
      f.string('kind').ne('cc'),
    ]),
  );
  const cc = await byKey(
    (f) => f.and([mine(f), f.string('kind').eq('cc')]),
    (status) => status === 'unread',
  );
  const unassigned =
    viewer.canManage && ctx.options.extensions?.boxes.has('unassigned')
      ? await byKey(
          (f) => f.string('status').eq('unassigned'),
          () => true,
        )
      : undefined;
  const started = new Map<string, number>();
  for (const row of await db.repository<RunRow>(COLLECTIONS.runs).groupBy({
    by: ['approvalKey'],
    filter: { initiatorId: viewer.id, latest: true },
    aggregate: (a) => ({ total: a.count() }),
  }))
    started.set(row.approvalKey, 0);
  for (const row of await db
    .repository<{ approvalKey: string; applicantId: string; status: string }>(
      COLLECTIONS.documents,
    )
    .groupBy({
      by: ['approvalKey'],
      filter: { applicantId: viewer.id, status: 'draft' },
      aggregate: (a) => ({ total: a.count() }),
    }))
    started.set(row.approvalKey, 0);

  const keys = new Set(
    [pending, done, cc, started, unassigned].flatMap((counts) =>
      counts ? [...counts.keys()] : [],
    ),
  );
  const models = await ctx.currentModels(keys);
  const names = new Map<string, { name: string; icon: string }>();
  const groups = (counts: ReadonlyMap<string, number>): ApprovalTaskGroup[] => {
    const result: ApprovalTaskGroup[] = [];
    for (const [approvalKey, count] of counts) {
      let named = names.get(approvalKey);
      if (!named) {
        const model = models.get(approvalKey);
        named = model
          ? {
              name: modelText(model, model.approval.name, viewer.locale),
              icon: model.approval.icon ?? 'file-check',
            }
          : { name: approvalKey, icon: 'file-check' };
        names.set(approvalKey, named);
      }
      result.push({ approvalKey, ...named, count });
    }
    return result.sort((a, b) => a.name.localeCompare(b.name, viewer.locale));
  };
  return {
    pending: groups(pending),
    done: groups(done),
    cc: groups(cc),
    mine: groups(started),
    ...(unassigned ? { unassigned: groups(unassigned) } : {}),
  };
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
