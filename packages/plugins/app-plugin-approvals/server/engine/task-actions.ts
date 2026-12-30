import type { AvailableAction, ExtensionInput } from '../../shared/actions.js';
import {
  checkPersonFields,
  prepareRelationValues,
} from '../documents/relations.js';
import { matchActions } from './actions.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';
import { COLLECTIONS } from '../../shared/names.js';
import { actionAllowsSet } from '../code/hook-set.js';
import type { CompiledNode, FlowModel } from '../compiler/index.js';
import { fieldChanges } from '../documents/changes.js';
import type { DocumentRow } from '../documents/lifecycle.js';
import { sameId, type NodeRunRow, type RunRow, type TaskRow } from './rows.js';
import { fail, reused } from './errors.js';
import { requestDigest } from './store.js';
import { jsonObject } from './titles.js';
import {
  type EngineActor,
  type EngineResult,
  type HookAction,
  type Operation,
  type TaskAction,
  type TaskActionInput,
  type WorkNode,
} from './types.js';
import type { EngineContext } from './context.js';

import { PrecheckRollback } from './precheck.js';

export class TaskActions {
  public constructor(private readonly ctx: EngineContext) {}
  public async availableActions(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    actor: EngineActor,
    tasks: readonly TaskRow[],
  ): Promise<AvailableAction[]> {
    return (
      await matchActions(this.ctx.options.actions, db, run, model, actor, tasks)
    ).map((m) => m.view);
  }

  /** Omitting the receipt is reserved for the rollback-only precheck. */
  public async executeAction(
    documentId: string,
    actor: EngineActor,
    input: ExtensionInput,
    requestId?: string,
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const registry = this.ctx.options.actions;
    const action = registry?.entries.get(input.key);
    if (!registry || !action)
      fail('ACTION_NOT_ALLOWED', 'Unknown approval action.');
    const before = await this.ctx.options.database
      .connection()
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { documentId, latest: true } });
    if (!before)
      fail('INVALID_DOCUMENT_STATE', 'The document has not been submitted.');
    // Bind the receipt to the actor, target and payload. The run already scopes the receipt.
    const operation =
      'extension:' +
      requestDigest({
        actor: actor.id,
        key: input.key,
        task: input.taskId ?? null,
        input: input.input,
      });
    return this.ctx.onRun(
      before,
      operation,
      requestId ?? '',
      actor,
      [],
      async (op) => {
        if (!op.run.latest) fail('DOCUMENT_CHANGED', 'This round has ended.');
        const tasks = await this.ctx.store.tasks(op.db, { runId: op.run.id });
        const owns = tasks.some((t) => t.assigneeId === actor.id);
        if (!owns && !actor.admin && actor.id !== op.run.initiatorId)
          fail('NOT_PARTICIPANT', 'You do not take part in this round.');
        if (!action.statuses.includes(op.run.status))
          fail(
            'INVALID_DOCUMENT_STATE',
            'The action is unavailable in this state.',
          );
        const task = tasks.find((t) => String(t.id) === input.taskId);
        if (action.target === 'task') {
          if (!task || task.assigneeId !== actor.id)
            fail('NOT_ASSIGNEE', 'The task is not yours.');
          if (task.status !== 'pending')
            fail('TASK_NOT_PENDING', 'The task is no longer pending.');
        } else if (input.taskId !== undefined)
          fail('INVALID_ARGUMENT', 'Document actions take no task ID.');
        const [match] = await matchActions(
          registry,
          op.db,
          op.run,
          op.model,
          actor,
          tasks,
          input,
        );
        if (!match) fail('ACTION_NOT_ALLOWED', 'This action is not available.');
        const parsed = await action.schema.safeParseAsync(input.input);
        if (!parsed.success)
          fail('INVALID_ARGUMENT', 'Invalid action input.', {
            field: 'input.' + parsed.error.issues[0]?.path.join('.'),
          });
        const { data, notify } = await action.execute(
          match.context,
          parsed.data,
        );
        const eventId = String(
          await this.ctx.store.event(
            op,
            'extension',
            { ...data, key: action.key },
            task,
            match.context.node.key,
          ),
        );
        if (notify) {
          const extension = registry.notices
            .list()
            .find((n) => n.event === notify.event);
          if (!extension || extension.context === 'unassigned')
            fail('INVALID_ARGUMENT', 'Unknown participant notification.');
          const recipients = [...new Set(notify.userIds)];
          if (recipients.some((id) => !match.context.participants.has(id)))
            fail('INVALID_ASSIGNEE', 'Notify active participants only.');
          op.action = {
            type: extension.event,
            actorId: actor.id,
            comment: notify.comment ?? null,
          };
          await this.ctx.transitions.notice(
            op,
            extension.context,
            recipients,
            eventId,
            task,
            extension,
          );
        }
        if (requestId === undefined) throw new PrecheckRollback({});
        return { eventId };
      },
      () => input.revision,
      { bump: action.bumpRevision, preview: requestId === undefined },
    );
  }

  /** Writes a comment on the document's last run. Who may comment is the route's call (api.md section 4). */
  public async comment(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly comment: string;
    readonly taskId?: string;
  }): Promise<EngineResult> {
    if (!input.comment.trim())
      fail('COMMENT_REQUIRED', 'A comment is required.', { field: 'comment' });
    return this.ctx.transitions.onDocument(input, 'comment', async (op) => {
      const task = input.taskId
        ? await this.ctx.store.task(op.db, input.taskId)
        : undefined;
      if (task) {
        this.ctx.transitions.requireAssignee(op, task);
        if (!sameId(task.runId, op.run.id) || task.status !== 'pending')
          fail('TASK_NOT_PENDING', 'This task is not pending on this run.');
      }
      await this.ctx.store.event(
        op,
        'comment',
        { comment: input.comment },
        task,
      );
      return {};
    });
  }

  /** The people a task action's input names, read before its transaction opens. */
  public named(
    action: TaskAction,
    input: Omit<TaskActionInput, 'requestId'>,
  ): string[] {
    return [
      ...(input.userId ? [input.userId] : []),
      ...(this.ctx.options.extensions?.taskActions
        .get(action)
        ?.people?.(input) ?? []),
    ];
  }

  private isDecision(
    action: TaskAction,
    node: CompiledNode | undefined,
  ): boolean {
    const handler = this.ctx.options.extensions?.taskActions.get(action);
    if (handler)
      return (
        !!node &&
        (node.type === 'approve' || node.type === 'handle') &&
        (handler.decision?.(node) ?? false)
      );
    return (
      action === 'approve' ||
      action === 'complete' ||
      action === 'return' ||
      action === 'reject'
    );
  }

  public async act(
    taskId: string,
    action: TaskAction,
    actor: EngineActor,
    input: TaskActionInput,
  ): Promise<EngineResult> {
    const outside = this.ctx.options.database.connection();
    const rawTask = await outside
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!rawTask)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const [task] = await this.ctx.store.hydrateTasks(outside, [rawTask]);
    const run = await outside
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: task.runId } });
    if (!run) fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    // Permission comes before any receipt, revision or state, so a stranger neither probes
    // other documents' tasks nor contends for their write lock.
    const handler = this.ctx.options.extensions?.taskActions.get(action);
    handler?.authorize?.(task, actor);
    if (action === 'markRead') return this.markCopy(run, task, actor, input);
    const named = this.named(action, input);
    let draft:
      { readonly before: DocumentRow; readonly values: JsonObject } | undefined;
    if (
      task.assigneeId === actor.id &&
      task.status === 'pending' &&
      run.status === 'running' &&
      Object.keys(input.values ?? {}).length &&
      !(await this.ctx.transitions.request(
        outside,
        String(run.id),
        input.requestId,
        action,
      ))
    ) {
      const model = await this.ctx.options.definitions.model(run.versionId);
      if (
        this.isDecision(action, model.places.get(task.nodeKey)?.node) &&
        input.revision === run.revision
      ) {
        const before = await this.ctx.data.documentRow(
          outside,
          String(run.documentId),
        );
        const values = await prepareRelationValues(
          outside,
          model,
          this.ctx.options.extensions?.reservedHookCollections,
          task.nodeKey,
          actor,
          jsonObject(input.values),
          JSON.parse(before.data) as JsonObject,
        );
        draft = { before, values };
      }
    }
    const result = await this.ctx.onRun(
      run,
      handler?.receipt?.(taskId, actor.id) ?? action,
      input.requestId,
      actor,
      named,
      async (op) => {
        const current = await this.ctx.store.task(op.db, taskId);
        if (draft)
          this.ctx.data.checkPreparedDocument(
            await this.ctx.transitions.documentOf(op),
            draft.before,
          );
        else if (
          Object.keys(input.values ?? {}).length &&
          current.assigneeId === actor.id &&
          current.status === 'pending' &&
          this.isDecision(action, op.model.places.get(current.nodeKey)?.node)
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        await this.perform(
          op,
          current,
          action,
          draft ? { ...input, values: draft.values } : input,
        );
        return { taskId: String(current.id) };
      },
      (model) => {
        if (!this.isDecision(action, model.places.get(task.nodeKey)?.node))
          return undefined;
        const revision = input.revision;
        if (
          revision === undefined ||
          !Number.isSafeInteger(revision) ||
          revision < 0
        )
          fail('INVALID_ARGUMENT', 'The opened run revision is required.', {
            field: 'revision',
          });
        return revision;
      },
    );
    return { ...result, taskId };
  }

  public async perform(
    op: Operation,
    task: TaskRow,
    action: Exclude<TaskAction, 'markRead'>,
    input: TaskActionInput,
    precheck = false,
  ): Promise<JsonObject | void> {
    // Checked again inside the transaction: the seat may have changed hands since the first read.
    const handler = this.ctx.options.extensions?.taskActions.get(action);
    handler?.authorize?.(task, op.actor);
    if (op.run.status !== 'running')
      fail('INVALID_DOCUMENT_STATE', 'The document is not running.', {
        status: op.run.status,
      });
    const node = op.model.places.get(task.nodeKey)?.node;
    if (node?.type !== 'approve' && node?.type !== 'handle')
      fail('ACTION_NOT_ALLOWED', `Node "${task.nodeKey}" has no such action.`);
    const nodeRun = await this.ctx.store.nodeRun(op.db, task.nodeRunId);
    if (nodeRun.status !== 'active')
      fail('TASK_NOT_PENDING', 'The task is no longer open.');

    const comment = input.comment?.trim() ? input.comment : null;
    op.taskAction = action;
    op.action = {
      type: handler?.event ?? (action === 'complete' ? 'done' : action),
      comment,
      actorId: op.actor.id,
    };
    const values = jsonObject(input.values);
    if (!this.isDecision(action, node) && Object.keys(values).length)
      fail('FIELD_NOT_WRITABLE', 'Only decisions can write fields.');
    if (handler?.requirePending) {
      this.ctx.transitions.requireAssignee(op, task);
      if (task.status !== 'pending')
        fail('TASK_NOT_PENDING', 'The task is not pending.', {
          status: task.status,
        });
    }
    if (handler)
      return handler.run(
        this.ctx.kernel,
        op,
        task,
        nodeRun,
        node,
        input,
        comment,
        precheck,
        action,
      );
    if (
      action !== 'approve' &&
      action !== 'reject' &&
      action !== 'complete' &&
      action !== 'return'
    )
      fail('FEATURE_UNAVAILABLE', 'Missing task action ' + action);
    this.ctx.options.extensions?.taskGuard?.(task, action, op.actor);

    this.ctx.transitions.requireAssignee(op, task);
    if (task.status !== 'pending')
      fail('TASK_NOT_PENDING', 'The task is not pending.', {
        status: task.status,
      });
    switch (action) {
      case 'approve':
        if (node.type !== 'approve')
          fail(
            'ACTION_NOT_ALLOWED',
            'A handling node is completed, not approved.',
          );
        if (node.actions.approveNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to approve.', {
            field: 'comment',
          });
        break;
      case 'complete':
        if (node.type !== 'handle')
          fail(
            'ACTION_NOT_ALLOWED',
            'An approval node is approved, not completed.',
          );
        if (node.actions.doneNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to complete.', {
            field: 'comment',
          });
        break;
      case 'reject':
        if (node.type !== 'approve' || !node.actions.reject)
          fail('ACTION_NOT_ALLOWED', 'This node does not allow rejection.');
        if (node.actions.rejectNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to reject.', {
            field: 'comment',
          });
        break;
      case 'return': {
        if (!comment)
          fail('COMMENT_REQUIRED', 'A comment is required to return.', {
            field: 'comment',
          });
        const targets = await this.returnTargets(
          op.db,
          op.run,
          op.model,
          nodeRun,
          node,
        );
        const target = input.target ?? 'applicant';
        if (!targets.includes(target))
          fail('INVALID_RETURN_TARGET', `Cannot return to "${target}".`, {
            targets,
          });
        input = { ...input, target };
        break;
      }
    }
    const hookAction: HookAction = action === 'complete' ? 'done' : action;
    const set = await this.beforeTaskAction(
      op,
      node,
      nodeRun,
      task,
      hookAction,
      comment,
      input,
      precheck,
    );
    if (precheck) return set;
    const diff: JsonObject =
      op.changes && Object.keys(op.changes).length
        ? { changes: op.changes }
        : {};

    switch (action) {
      case 'approve':
      case 'complete':
        await this.ctx.store.closeTask(
          op,
          task,
          action === 'approve' ? 'approved' : 'done',
          comment,
        );
        await this.ctx.store.event(
          op,
          hookAction === 'done' ? 'done' : 'approve',
          { comment, ...diff },
          task,
        );
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.ctx.progression.settleNode(op, nodeRun, node);
      case 'reject':
        await this.ctx.store.closeTask(op, task, 'rejected', comment);
        await this.ctx.store.event(op, 'reject', { comment, ...diff }, task);
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.ctx.progression.settleNode(op, nodeRun, node, comment);
      case 'return': {
        const target = input.target!;
        await this.ctx.store.closeTask(op, task, 'returned', comment);
        await this.ctx.store.cancelOpen(op, nodeRun);
        await this.ctx.store.event(
          op,
          'return',
          { comment, target, ...diff },
          task,
        );
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        await this.ctx.store.finishNodeRun(op, nodeRun, 'cancelled', null);
        await this.ctx.hooks.afterLeave(op, node, nodeRun, 'returned', target);
        await this.ctx.progression.finishChild(op, nodeRun, target);
        if (target === 'applicant') {
          op.conclusion = 'return';
          return;
        }
        return this.ctx.progression.walk(op, op.model.places.get(target)!.node);
      }
    }
  }

  public async beforeTaskAction(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    precheck: boolean,
    decision: boolean = actionAllowsSet(action),
    required: boolean = action === 'approve' || action === 'done',
  ): Promise<JsonObject> {
    const enabled = await this.ctx.hooks.hasNodeHook(
      op.model,
      node.key,
      'beforeAct',
    );
    const values = (input.values ?? {}) as JsonObject;
    if (!enabled && !decision) return {};
    const document = await this.ctx.transitions.documentOf(op);
    const previous = JSON.parse(document.data) as JsonObject;
    const { edited } =
      decision && (required || Object.keys(values).length > 0)
        ? await this.ctx.data.edits(
            op.db,
            op.model,
            document,
            node.key,
            op.actor.id,
            values,
            required,
          )
        : { edited: previous };
    const set = enabled
      ? await this.ctx.hooks.intercept(op.tx, op, document, {
          key: node.key,
          moment: 'beforeAct',
          column: node.key,
          previous,
          edited,
          initialValues: JSON.parse(op.run.initialData) as JsonObject,
          run: op.run.seq,
          now: op.now,
          extra: await this.ctx.hooks.actContext(
            op,
            node,
            nodeRun,
            task,
            action,
            comment,
            input,
          ),
          suffix: [
            node.key,
            nodeRun.attempt,
            String(task.id),
            action,
            op.run.revision + Number(precheck),
          ],
          canSet: decision,
          required,
        })
      : {};
    if (precheck) return this.ctx.hooks.visibleSet(op.model, node.key, set);
    const after = { ...edited, ...set };
    const snapshots = this.ctx.data.trustedPeople(document, previous);
    await checkPersonFields(op.db, op.model, after, snapshots);
    op.changes = fieldChanges(previous, edited, after);
    await this.ctx.data.storeEdits(op, document, after, snapshots);
    return set;
  }

  /** The return targets of a task on `node`: `applicant` and node keys (section 3.5). */
  public async returnTargets(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    nodeRun: NodeRunRow,
    node: WorkNode,
  ): Promise<string[]> {
    const allowed = node.actions.return;
    const targets: string[] = [];
    if (allowed.includes('applicant')) targets.push('applicant');
    if (!allowed.includes('previous') && !allowed.includes('visited'))
      return targets;
    const done = (
      await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
        filter: { runId: run.id, status: 'completed' },
        sort: (s) => s.field('id').desc(),
      })
    ).filter(
      (row) =>
        !model.places.get(row.nodeKey)?.container &&
        row.nodeKey !== model.places.get(node.key)?.parent?.node &&
        (row.nodeType === 'approve' ||
          row.nodeType === 'handle' ||
          this.ctx.options.extensions?.nodeTypes
            .get(row.nodeType)
            ?.container?.returnable?.(row)) &&
        row.nodeKey !== node.key &&
        Number(row.id) < Number(nodeRun.ext?.containerRunId ?? nodeRun.id) &&
        model.places.has(row.nodeKey),
    );
    if (allowed.includes('visited')) {
      for (const row of done)
        if (!targets.includes(row.nodeKey)) targets.push(row.nodeKey);
    } else if (done[0]) targets.push(done[0].nodeKey);
    return targets;
  }

  /**
   * D16 and D26 (engine.cc, engine.cc.middle). A copy belongs to its original run, even after resubmission.
   * Marking it never makes an approval decision.
   */
  private async markCopy(
    run: RunRow,
    task: TaskRow,
    actor: EngineActor,
    input: TaskActionInput,
  ): Promise<EngineResult> {
    const runId = String(run.id);
    const taskId = String(task.id);
    const { requestId, read = true } = input;
    const status = read ? 'read' : 'unread';
    const check = (row: TaskRow) => {
      if (
        row.kind !== 'cc' ||
        String(row.runId) !== runId ||
        (row.status !== 'read' && row.status !== 'unread')
      )
        fail('ACTION_NOT_ALLOWED', 'Only a copy can be marked read or unread.');
      if (row.assigneeId !== actor.id)
        fail('NOT_ASSIGNEE', 'The task is not yours.');
    };
    check(task);
    const replay = async (db: DatabaseConnection) => {
      const current = await this.ctx.store.task(db, taskId);
      check(current);
      const seen = await this.ctx.transitions.request(
        db,
        runId,
        requestId,
        'markRead',
      );
      if (seen) {
        // Legacy receipts only stored taskId. A copy cannot be reassigned and the only old target was read.
        const response = seen.response;
        if (
          response.taskId !== taskId ||
          (response.actorId === undefined && response.read === undefined
            ? !read
            : response.actorId !== actor.id || response.read !== read)
        )
          reused();
      }
      return { current, seen };
    };
    const lock = await this.ctx.transitions.runLock(runId);
    const result = await this.ctx.transitions.confirmAfterRollback(
      async () =>
        (await replay(this.ctx.options.database.connection())).seen
          ? { replayed: true }
          : undefined,
      () =>
        this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          await lock(db);
          const { current, seen } = await replay(db);
          if (seen) return { replayed: true };
          const now = this.ctx.clock();
          if (current.status !== status) {
            const { updatedCount } = await db
              .repository<TaskRow>(COLLECTIONS.tasks)
              .updateMany({
                filter: {
                  id: current.id,
                  kind: 'cc',
                  assigneeId: actor.id,
                  status: current.status,
                },
                values: { status, actedAt: read ? now : null, updatedAt: now },
              });
            if (updatedCount !== 1)
              fail('DOCUMENT_CHANGED', 'The copy changed. Refresh it.');
            await this.ctx.store.event(
              { db, run, actor, now },
              status,
              {},
              current,
            );
          }
          await this.ctx.transitions.saveRequest(
            db,
            runId,
            requestId,
            'markRead',
            { taskId, actorId: actor.id, read },
            now,
          );
          return { replayed: false };
        }),
    );
    return {
      ...(await this.ctx.transitions.result(
        String(run.documentId),
        result.replayed,
      )),
      taskId,
    };
  }
}
