import { fieldViews } from '../../../shared/field-display.js';
import type { JsonObject } from '@nocobase/lifecycle';
import { compatibleDraft, draftFieldLabel } from '../relations.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import {
  isPluginDraft,
  type DocumentRow,
  type DocumentState,
} from '../lifecycle.js';
import type {
  CompiledApproveNode,
  CompiledHandleNode,
  FlowModel,
} from '../../compiler/index.js';
import {
  documentSummary,
  visibleTitle,
  visibleReference,
  modelText,
} from '../../engine/engine.js';
import { nodeAfter } from '../../engine/flow.js';
import {
  type NodeRunRow,
  type RunRow,
  type TaskRow,
} from '../../engine/rows.js';
import { visibleValues, type VisibleAccess } from '../fields.js';
import { modelDisplay } from '../display.js';
import { modelFields } from '../../../shared/definition/model.js';
import { userRefs, type ApprovalUserRef } from '../users.js';
import type {
  TaskActionName,
  ApprovalTaskView,
  ApprovalCopy,
  ApprovalNodeView,
  ApprovalDocumentActions,
  ApprovalDocument,
} from '../../../shared/views.js';
import {
  type Row,
  type Viewer,
  iso,
  idOf,
  fail,
  type Identity,
  revisionCauseOf,
} from './shared.js';
import type { ViewContext } from './context.js';
import {
  nodeName,
  versionNo,
  draftTitle,
  formPage,
  pageNode,
} from './presentation.js';

/**
 * How a container ended without success: the results that end the round, the `rejected` outcome an approve node also
 * records, for a container that lets the round go on, and `skipped`, for one none of whose steps took part.
 */
const CONTAINER_ENDS: ReadonlyMap<string | null, ApprovalNodeView['ended']> =
  new Map([
    ['reject', 'rejected'],
    ['rejected', 'rejected'],
    ['return', 'returned'],
    ['cancel', 'cancelled'],
    ['skipped', 'skipped'],
  ]);

// ---------------------------------------------------------------------------------------------------------------
// Documents (section 4).

/** The detail of one document as `viewer` may see it. */
export async function documentDetail(
  ctx: ViewContext,
  documentId: string,
  viewer: Viewer,
  taskId?: string,
): Promise<ApprovalDocument> {
  const db = ctx.db();
  // Read revision before the materialized values so the response never pairs older values with a newer revision.
  const runs = await ctx.runsOf(db, documentId);
  const document = await ctx.visibleDocument(db, documentId, viewer);
  const identity = await ctx.identity(document, runs, viewer, db);
  const stored = JSON.parse(document.data) as JsonObject;
  const run = runs.find((row) => row.latest);
  if (idOf(document.runId) !== idOf(run?.id))
    fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
  const model = run
    ? await ctx.options.definitions.model(run.versionId)
    : await ctx.options.definitions.versionFor(document.approvalKey);
  const { status, applicantId } = document;
  const draft =
    status === 'draft' && model ? compatibleDraft(model, stored) : undefined;
  const record = draft?.values ?? stored;
  const people = new Set<string>([applicantId]);

  let nodes: ApprovalNodeView[] = [];
  let runTasks: TaskRow[] = [];
  if (run && model) {
    runTasks = await ctx.tasksOf(db, [run.id]);
    for (const task of runTasks) {
      if (task.assigneeId) people.add(task.assigneeId);
      if (task.seat) people.add(task.seat.ownerId);
    }
  }
  const nodeRuns =
    run && model
      ? await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
          filter: { runId: run.id },
          sort: (s) => s.field('id').asc(),
        })
      : [];
  // The nodes after the current one; none when it is the last (previewPath without a node starts from the first).
  const next =
    run && model && run.status === 'running' && run.currentNodeKey
      ? nodeAfter(model, run.currentNodeKey)
      : undefined;
  const todo =
    run && model && next
      ? await ctx.options.engine.previewPath(
          model,
          record,
          run.initiatorId,
          next,
          nodeRuns,
        )
      : [];
  todo.forEach((step) => step.assignees.forEach((id) => people.add(id)));
  const refs = await userRefs(db, people);

  const myOpen =
    run && !viewer.scopedKey
      ? runTasks.filter(
          (task) =>
            task.assigneeId === viewer.id &&
            (task.status === 'pending' || task.status === 'waiting'),
        )
      : [];
  const selected = myOpen.find(
    (task) => task.status === 'pending' && String(task.id) === taskId,
  );
  const selection = selected ? [selected] : myOpen;
  const personalSession =
    !viewer.scopedKey &&
    run?.status === 'running' &&
    !!ctx.options.extensions?.seatResolver &&
    (await viewer.personalSession?.()) === true;
  const exits = personalSession
    ? ((await ctx.options.extensions?.seatResolver?.exits?.(
        db,
        runTasks,
        viewer.id,
      )) ?? new Set<string>())
    : new Set<string>();
  const myCopies: ApprovalCopy[] = [];
  const sequences = new Map(runs.map((row) => [String(row.id), row.seq]));
  for (const task of identity.tasks) {
    const seq = sequences.get(String(task.runId));
    if (seq === undefined) continue;
    const copy = copyView(model, task, seq, viewer.locale);
    if (copy) myCopies.push(copy);
  }
  const myTasks: ApprovalTaskView[] = [];
  if (run && model)
    for (const task of myOpen)
      myTasks.push(
        await myTask(
          ctx,
          db,
          run,
          model,
          task,
          refs,
          viewer.locale,
          exits.has(String(task.id)),
        ),
      );

  if (run && model) {
    nodes = await Promise.all(
      nodeRuns.map(async (nodeRun): Promise<ApprovalNodeView> => {
        const visited = model.places.get(nodeRun.nodeKey)?.node;
        const custom = visited?.type === 'plugin';
        const ended =
          custom && visited.container && nodeRun.status === 'completed'
            ? CONTAINER_ENDS.get(nodeRun.outcome)
            : undefined;
        const plugin = nodeRun.ext?.missingAtEntry
          ? undefined
          : ctx.options.extensions?.nodeTypes.get(nodeRun.nodeType);
        const tasks = runTasks.filter(
          (task) => String(task.nodeRunId) === String(nodeRun.id),
        );
        return {
          ...ctx.options.engine.completion(
            model.places.get(nodeRun.nodeKey)?.node,
            tasks,
          ),
          id: String(nodeRun.id),
          ...(nodeRun.ext?.containerRunId
            ? { containerId: nodeRun.ext.containerRunId }
            : {}),
          key: nodeRun.nodeKey,
          name: nodeName(model, nodeRun.nodeKey, viewer.locale),
          type: nodeRun.nodeType,
          ...(custom && !plugin && nodeRun.status === 'active'
            ? { unavailable: true }
            : {}),
          ...(plugin?.view
            ? { pluginView: await plugin.view(nodeRun, viewer) }
            : {}),
          status:
            nodeRun.status === 'active'
              ? 'active'
              : nodeRun.status === 'completed'
                ? 'done'
                : // Cancelled: the run ended while this step was in progress; it was not skipped.
                  'stopped',
          ...(ended ? { ended } : {}),
          tasks: tasks.map((task) =>
            taskView(ctx, model, task, refs, viewer.locale),
          ),
        };
      }),
    );
    nodes.push(
      ...todo.map((step) => ({
        key: step.nodeKey,
        ...(step.containerKey ? { containerKey: step.containerKey } : {}),
        ...(step.policy ? { policy: step.policy } : {}),
        ...(step.verdict ? { verdict: step.verdict } : {}),
        // The engine names a step in the default locale; the page shows it in the viewer's.
        name: nodeName(model, step.nodeKey, viewer.locale),
        type: step.type,
        ...(step.description ? { description: step.description } : {}),
        status: 'todo' as const,
        ...(step.deferred ? { deferred: true } : {}),
        tasks: [],
        assignees: step.assignees.map((id) => refs.get(id)!),
      })),
    );
  }

  const access = model
    ? ctx.access(model, status, identity, selection, selected)
    : new Map<string, VisibleAccess>();
  const baseActions = await actions(
    ctx,
    runTasks,
    db,
    status,
    run,
    model,
    identity,
    viewer,
  );
  const version = run
    ? { id: String(run.versionId), no: await versionNo(ctx, run.versionId) }
    : null;
  return {
    id: documentId,
    refKey: model ? visibleReference(model, document.refKey, record) : null,
    documentNo: document.documentNo ?? null,
    ...(document.writeBackResults?.length
      ? {
          writeBackResults: document.writeBackResults.filter(({ path }) =>
            access.has(path.split('.')[1]),
          ),
        }
      : {}),
    ...(isPluginDraft(document) ? { pluginDraft: true } : {}),
    approvalKey: document.approvalKey,
    name: model ? modelText(model, model.approval.name, viewer.locale) : '',
    icon: model?.approval.icon ?? 'file-check',
    status,
    ...revisionCauseOf(run),
    title:
      draft && model
        ? draftTitle(
            ctx,
            document,
            model,
            draft,
            refs.get(applicantId),
            viewer.locale,
          )
        : model
          ? visibleTitle(
              model,
              document,
              document.id,
              viewer.locale,
              ctx.options.defaultLocale ?? 'en-US',
            )
          : `${document.approvalKey} #${documentId}`,
    ...(model && draft?.dropped.length && identity.applicant
      ? {
          draftLoss: {
            labels: draft.dropped.map((name) =>
              draftFieldLabel(model, stored, name, viewer.locale),
            ),
            fields: draft.dropped.filter((name) => access.has(name)),
            concealed: draft.dropped.some((name) => !access.has(name)),
          },
        }
      : {}),
    summary: model
      ? Object.fromEntries(
          Object.entries(documentSummary(model, record)).filter(([field]) =>
            access.has(field),
          ),
        )
      : {},
    initiator: refs.get(applicantId) ?? null,
    version,
    run: run
      ? {
          id: String(run.id),
          seq: run.seq,
          revision: run.revision,
          status: run.status,
          currentNodeKey: run.currentNodeKey,
          startedAt: iso(run.startedAt)!,
          endedAt: iso(run.endedAt),
          nodes,
        }
      : null,
    values: visibleValues(record, access),
    initialValues: run
      ? visibleValues(JSON.parse(run.initialData) as Row, access)
      : null,
    fields: fieldViews(
      access,
      modelFields(model?.documentModel),
      modelDisplay(model, viewer.locale),
      identity.applicant && (status === 'draft' || status === 'returned')
        ? model?.approval.startFormOrder
        : undefined,
    ),
    myTasks,
    myCopies,
    actions: {
      ...baseActions,
      ...(viewer.scopedKey
        ? {}
        : (ctx.options.extensions?.actionViews.seatActions?.(
            runTasks,
            viewer.id,
            personalSession,
            exits,
          ) ?? {})),
    },
    ...(model
      ? await formPage(
          ctx,
          model,
          viewer.scopedKey
            ? null
            : pageNode(ctx, status, identity, selection, runTasks, viewer),
          viewer.locale,
        )
      : { ui: null }),
  };
}

/**
 * The document `documentId`. Identity comes before existence: only an administrator learns that a document does not
 * exist; anyone else is told they take no part in it.
 */
export async function requireVisibleDocument(
  ctx: ViewContext,
  documentId: string,
  viewer: Viewer,
): Promise<DocumentRow> {
  const db = ctx.db();
  const document = await ctx.visibleDocument(db, documentId, viewer);
  await ctx.identity(document, await ctx.runsOf(db, documentId), viewer, db);
  return document;
}

async function actions(
  ctx: ViewContext,
  tasks: readonly TaskRow[],
  db: DatabaseConnection,
  status: DocumentState,
  run: RunRow | undefined,
  model: FlowModel | undefined,
  identity: Identity,
  viewer: Viewer,
): Promise<ApprovalDocumentActions> {
  const applicant = identity.applicant;
  let withdraw: { allowed: boolean; reason?: string } = { allowed: false };

  if (run && model && status === 'running') {
    if (applicant) {
      const reason = await ctx.options.engine.withdrawBlocker(db, run, model);
      withdraw = reason ? { allowed: false, reason } : { allowed: true };
    }
  }
  return {
    ...(run && model && !viewer.scopedKey
      ? {
          extensions: await ctx.options.engine.availableActions(
            db,
            run,
            model,
            { id: viewer.id, admin: viewer.canManage === true },
            tasks,
          ),
        }
      : {}),
    submit: applicant && status === 'draft',
    resubmit: applicant && status === 'returned',
    edit: applicant && (status === 'draft' || status === 'returned'),
    delete: applicant && status === 'draft',
    cancel: applicant && status === 'returned',
    comment:
      run !== undefined &&
      (applicant ||
        identity.tasks.some((task) => task.assigneeId === viewer.id)),
    withdraw,
    terminate:
      viewer.canManage === true &&
      (status === 'running' || status === 'returned'),
    ...(await ctx.options.extensions?.actionViews.documentActions?.(
      ctx.options.engine.kernel,
      db,
      tasks,
      run,
      model,
      viewer,
      applicant,
      status,
    )),
    manage: viewer.canManage === true && status === 'running',
  };
}

/** My open task with what I may do on it now. */
async function myTask(
  ctx: ViewContext,
  db: DatabaseConnection,
  run: RunRow,
  model: FlowModel,
  task: TaskRow,
  refs: ReadonlyMap<string, ApprovalUserRef>,
  locale?: string,
  canExit = false,
): Promise<ApprovalTaskView> {
  const view = taskView(ctx, model, task, refs, locale);
  const node = model.places.get(task.nodeKey)?.node;
  if (
    task.status !== 'pending' ||
    run.status !== 'running' ||
    !node ||
    (node.type !== 'approve' && node.type !== 'handle')
  )
    return { ...view, allowed: [] };
  const work: CompiledApproveNode | CompiledHandleNode = node;
  const extra = ctx.options.extensions?.actionViews.task?.(task, work, canExit);
  if (extra?.exclusive) return { ...view, allowed: extra.allowed ?? [] };
  const allowed: TaskActionName[] = [];
  const needsComment: Partial<
    Record<'approve' | 'reject' | 'complete' | 'return', boolean>
  > = { return: true };
  if (work.type === 'approve') {
    allowed.push('approve');
    needsComment.approve = work.actions.approveNeedsComment;
    if (work.actions.reject) {
      allowed.push('reject');
      needsComment.reject = work.actions.rejectNeedsComment;
    }
  } else {
    allowed.push('complete');
    needsComment.complete = work.actions.doneNeedsComment;
  }
  const nodeRun = await db
    .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
    .findOne({ filter: { id: task.nodeRunId } });
  const targets = nodeRun
    ? await ctx.options.engine.returnTargets(db, run, model, nodeRun, work)
    : [];
  if (targets.length > 0) allowed.push('return');
  allowed.push(...(extra?.allowed ?? []));
  return {
    ...view,
    allowed,
    ...extra?.fields,
    returnTargets: targets.map((target) => ({
      target,
      name:
        target === 'applicant' ? 'applicant' : nodeName(model, target, locale),
    })),
    needsComment,
  };
}

export function copyView(
  model: FlowModel | undefined,
  task: TaskRow,
  runSeq: number,
  locale?: string,
): ApprovalCopy | undefined {
  if (
    task.kind !== 'cc' ||
    (task.status !== 'unread' && task.status !== 'read')
  )
    return undefined;
  return {
    taskId: String(task.id),
    runSeq,
    nodeName: model ? nodeName(model, task.nodeKey, locale) : task.nodeKey,
    createdAt: iso(task.createdAt)!,
    status: task.status as 'read' | 'unread',
  };
}

export function taskView(
  ctx: ViewContext,
  model: FlowModel | undefined,
  task: TaskRow,
  refs: ReadonlyMap<string, ApprovalUserRef>,
  locale?: string,
): ApprovalTaskView {
  const parentTaskId = idOf(task.parentTaskId);
  const fromTaskId = idOf(task.fromTaskId);
  return {
    id: String(task.id),
    kind: task.kind,
    status: task.status,
    ...(task.auto ? { auto: task.auto } : {}),
    nodeKey: task.nodeKey,
    nodeName: model ? nodeName(model, task.nodeKey, locale) : task.nodeKey,
    assignee: task.assigneeId
      ? (refs.get(task.assigneeId) ?? {
          id: task.assigneeId,
          nickname: task.assigneeId,
        })
      : null,
    ...ctx.options.extensions?.seatResolver?.taskFields?.(
      task,
      task.seat ? refs.get(task.seat.ownerId)! : null,
    ),
    comment: task.comment,
    actedAt: iso(task.actedAt),
    createdAt: iso(task.createdAt)!,
    workStartedAt: iso(
      task.workStartedAt ??
        (task.assigneeId &&
        task.kind !== 'cc' &&
        task.status !== 'waiting' &&
        task.status !== 'cancelled'
          ? task.createdAt
          : null),
    ),
    ...(parentTaskId ? { parentTaskId } : {}),

    ...(fromTaskId ? { fromTaskId } : {}),
  };
}
