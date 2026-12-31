import { fieldChanges, mergeFieldChanges } from '../documents/changes.js';
import { checkPersonFields } from '../documents/relations.js';
import { isSequential } from '../../shared/definition/approval-mode.js';
import {
  corePolicies,
  nodePolicy,
  seatsOf,
  type Seat as PolicySeat,
  type Verdict,
} from './policies.js';

import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';

import type { AutoAction, NodeContext } from '../../shared/hooks.js';
import { COLLECTIONS } from '../../shared/names.js';
import type {
  CompiledCcNode,
  CompiledNode,
  FlowModel,
} from '../compiler/index.js';
import { numericDocumentValues } from '../documents/fields.js';
import { ApprovalFlowsError } from '../errors.js';

import { matchChildren, chooseBranch, nodeAfter, stepOutput } from './flow.js';
import { type EventAction, type NodeRunRow, type TaskRow } from './rows.js';

import { fail } from './errors.js';
import { readableStepName } from './titles.js';
import {
  type AssigneeTrace,
  type AutoDecision,
  type HookAction,
  type Id,
  type Operation,
  type PeopleSnapshot,
  type PlanItem,
  type Seat,
  type WorkNode,
} from './types.js';

import type { EngineContext } from './context.js';
import type { ApprovalKernel } from './kernel.js';
import type { ApprovalNodeContext, NodeResult } from '../node-types.js';
export class Progression {
  private async scope(op: Operation, stepKeys: readonly string[]) {
    const keys = new Set(stepKeys);
    const steps = new Map<
      string,
      { outcome: string | null; values?: unknown }
    >();
    for (const key of stepKeys) {
      const place = op.model.places.get(key);
      if (place?.container && place.parent) {
        keys.add(place.parent.node);
        steps.set(key, { outcome: null });
      }
    }
    const record = JSON.parse(
      (await this.ctx.transitions.documentOf(op)).data,
    ) as JsonObject;
    const applicant = await this.ctx.store.user(op.db, op.run.initiatorId);
    const results = keys.size
      ? await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
          filter: (f) =>
            f.and([
              f.number('runId').eq(op.run.id),
              f.or([...keys].map((key) => f.string('nodeKey').eq(key))),
            ]),
          select: (s) => s.fields('status', 'nodeKey', 'outcome', 'ext'),
          sort: (s) => s.field('id').asc(),
        })
      : [];

    // Each new visit invalidates every child result, including children omitted this time.
    for (const row of results) {
      const node = op.model.places.get(row.nodeKey)?.node;
      if (node?.type === 'plugin')
        for (const branch of node.container?.branches ?? [])
          steps.set(branch.key, { outcome: null });
      if (row.status === 'completed')
        steps.set(row.nodeKey, stepOutput(row.outcome, row.ext ?? {}));
    }
    return {
      values: numericDocumentValues(op.model, record),
      relationKey: (field: string) =>
        op.model.documentModel.properties[field]?.source?.targetKey,
      steps,
      ...(applicant ? { applicant } : {}),
    };
  }
  /** The visits of `parent`'s child steps, in the order they were entered. */
  public async children(
    db: DatabaseConnection,
    parent: NodeRunRow,
  ): Promise<NodeRunRow[]> {
    const rows = await db
      .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
      .findMany({
        filter: (f) =>
          f.and([
            f.number('runId').eq(parent.runId),
            f.number('id').gt(parent.id),
          ]),
        sort: (s) => s.field('id').asc(),
      });
    return rows.filter((row) => row.ext?.containerRunId === String(parent.id));
  }
  private async cancelChildren(op: Operation, parent: NodeRunRow) {
    for (const row of await this.children(op.db, parent)) {
      if (row.status !== 'active') continue;
      const node = op.model.places.get(row.nodeKey)?.node;
      if (node?.type !== 'approve' && node?.type !== 'handle')
        fail('INVALID_ARGUMENT', 'Unsupported child node.');
      await this.ctx.store.cancelOpen(op, row);
      await this.ctx.store.finishNodeRun(op, row, 'cancelled', null);
      await this.ctx.hooks.afterLeave(op, node, row, 'cancelled');
    }
  }
  private async pluginContext(
    op: Operation,
    nodeRun: NodeRunRow,
    compiled: unknown,
  ): Promise<ApprovalNodeContext<unknown>> {
    const node = op.model.places.get(nodeRun.nodeKey)?.node;
    const container =
      node?.type === 'plugin' &&
      this.ctx.options.extensions?.nodeTypes.get(node.pluginType)?.container
        ? node.container
        : undefined;
    const context: ApprovalNodeContext<unknown> = {
      db: op.db,
      values: JSON.parse(
        (await this.ctx.transitions.documentOf(op)).data,
      ) as JsonObject,
      documentId: String(op.run.documentId),
      initiatorId: op.run.initiatorId,
      nodeRun,
      compiled,
      afterCommit: (callback) => op.tx.afterCommit(callback),
    };
    if (container)
      context.container = {
        children: () => this.children(op.db, nodeRun),
        matched: async () => {
          const { keys, errors } = matchChildren(
            container.branches,
            await this.scope(op, container.stepKeys),
          );
          if (errors.length)
            await this.ctx.store.event(
              op,
              'extension',
              {
                nodeType: nodeRun.nodeType,
                nodeRunId: String(nodeRun.id),
                // Evaluation diagnostics can contain the value of a hidden field.
                errors: errors.map(({ branch, message }) => ({
                  branch,
                  message: message.includes('empty value')
                    ? 'Empty value'
                    : message === 'Division by zero'
                      ? message
                      : 'Condition evaluation failed',
                })),
              },
              undefined,
              nodeRun.nodeKey,
              nodeRun,
              null,
            );
          return keys;
        },
        enterChildren: async (keys, ext) => {
          if (
            new Set(keys).size !== keys.length ||
            (await this.children(op.db, nodeRun)).length
          )
            fail('INVALID_ARGUMENT', 'Duplicate child entry.');
          if (ext) {
            await op.db
              .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
              .updateMany({ filter: { id: nodeRun.id }, values: { ext } });
            context.nodeRun = { ...nodeRun, ext };
          }
          for (const key of keys) {
            const child = op.model.places.get(key);
            if (
              !child?.container ||
              child.parent?.node !== nodeRun.nodeKey ||
              (child.node.type !== 'approve' && child.node.type !== 'handle')
            )
              fail('INVALID_ARGUMENT', 'Invalid container child.');
            await this.enterWork(op, child.node, String(nodeRun.id));
          }
        },
      };
    return context;
  }
  private async settlePlugin(
    op: Operation,
    context: ApprovalNodeContext<unknown>,
    result: Exclude<NodeResult, { kind: 'wait' }>,
  ): Promise<void> {
    const { nodeRun } = context;
    const plugin = this.ctx.options.extensions?.nodeTypes.get(nodeRun.nodeType);
    if (!plugin)
      fail(
        'FEATURE_UNAVAILABLE',
        'Missing approval node type: ' + nodeRun.nodeType,
      );
    if (plugin.container) await this.cancelChildren(op, nodeRun);
    if (result.kind === 'complete') {
      if (!plugin.outcomes.includes(result.outcome))
        fail('INVALID_ARGUMENT', 'Undeclared approval node outcome.');
    } else {
      op.conclusion = result.kind;
      op.conclusionComment = result.comment ?? null;
      op.action = {
        type: result.kind,
        comment: result.cause ? null : op.conclusionComment,
        actorId: result.actorId ?? null,
      };
    }
    let changes: JsonObject | undefined;
    if (result.kind === 'complete' && result.save) {
      // Submission and preceding edits can already have advanced updatedAt in this transaction.
      const document = await this.ctx.data.documentRow(
        op.db,
        context.documentId,
      );
      const { previous, edited, snapshots } = await this.ctx.data.edits(
        op.db,
        op.model,
        document,
        nodeRun.nodeKey,
        { id: op.run.initiatorId },
        result.save,
        false,
        true,
      );
      await checkPersonFields(op.db, op.model, edited, snapshots);
      changes = fieldChanges(previous, edited);
      op.changes = mergeFieldChanges(op.changes, changes);
      await this.ctx.data.storeEdits(op, document, edited, snapshots);
      context.values = edited;
    }
    const outcome = result.kind === 'complete' ? result.outcome : result.kind;
    const values = result.kind === 'complete' ? result.values : undefined;
    const numbers = result.kind === 'complete' ? result.numbers : undefined;
    const ext =
      values || result.cause
        ? {
            ...nodeRun.ext,
            ...(values ? { values } : {}),
            ...(values && numbers?.length ? { numbers } : {}),
            ...(result.cause ? { cause: result.cause } : {}),
          }
        : undefined;
    const ended: NodeRunRow = {
      ...nodeRun,
      status: 'completed',
      outcome,
      endedAt: op.now,
      ...(ext ? { ext } : {}),
    };
    if (op.conclusion && result.cause)
      op.describeConclusion = async (reader) =>
        plugin.describe?.(ended, reader);
    await this.ctx.store.finishNodeRun(
      op,
      nodeRun,
      'completed',
      outcome,
      null,
      ext,
    );
    await this.ctx.store.event(
      op,
      'extension',
      {
        nodeType: nodeRun.nodeType,
        ...(changes ? { changes } : {}),
        outcome,
        nodeRunId: String(nodeRun.id),
        ...(plugin.publishResults && values ? { values } : {}),
        ...(result.comment && !result.cause ? { comment: result.comment } : {}),
      },
      undefined,
      nodeRun.nodeKey,
      nodeRun,
      null,
    );
    if (!this.ctx.options.simulateNodes)
      await plugin.leave?.({ ...context, nodeRun: ended }, 'completed');
    const node = op.model.places.get(nodeRun.nodeKey)?.node;
    if (node?.type !== 'plugin') return;
    if (result.kind === 'complete')
      await this.ctx.hooks.afterLeave(op, node, ended, result.outcome);
    else
      op.leaving = {
        node,
        run: ended,
        ...(result.kind === 'return'
          ? { outcome: 'returned', target: 'applicant' }
          : { outcome: result.kind === 'reject' ? 'rejected' : 'cancelled' }),
      };
  }
  public async resume({
    nodeRunId,
    requestId,
    result,
  }: Parameters<ApprovalKernel['resumeNode']>[0]): Promise<void> {
    const { transitions, store } = this.ctx;
    const db = this.ctx.options.database.connection();
    const row = await db
      .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
      .findOne({ filter: { id: nodeRunId } });
    if (row?.status !== 'active' || row.ext?.missingAtEntry) return;
    const runId = String(row.runId);
    const before = await store.run(db, runId);
    const model = await this.ctx.options.definitions.model(before.versionId);
    const node = model.places.get(row.nodeKey)?.node;
    if (
      node?.type !== 'plugin' ||
      !this.ctx.options.extensions?.nodeTypes.has(node.pluginType)
    )
      return;
    const actor = { id: 'system' };
    const prepared = await transitions.prepare(
      model,
      actor,
      before.initiatorId,
    );
    const lock = await transitions.runLock(runId);
    await transitions.transaction(async (tx) => {
      const connection = tx.handle as DatabaseConnection;
      await lock(connection);
      const run = await store.run(connection, runId);
      if (
        !run.latest ||
        run.status !== 'running' ||
        run.currentNodeKey !== row.nodeKey
      )
        return;
      const active = await connection
        .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
        .findOne({ filter: { id: nodeRunId, status: 'active' } });
      const operation = 'resume:' + nodeRunId;
      if (
        !active ||
        (await transitions.request(connection, runId, requestId, operation))
      )
        return;
      const op = transitions.operation(
        connection,
        tx,
        await transitions.bump(connection, run),
        actor,
        this.ctx.clock(),
        prepared,
      );
      await this.settlePlugin(
        op,
        await this.pluginContext(op, active, node.compiled),
        result,
      );
      if (!op.conclusion) await this.walk(op, nodeAfter(model, node.key));
      await transitions.finish(op);
      await transitions.saveRequest(
        connection,
        runId,
        requestId,
        operation,
        {},
        op.now,
      );
    });
  }

  public constructor(private readonly ctx: EngineContext) {}
  // ---------------------------------------------------------------------------------------------------------------
  // Advancing (sections 3.3–3.5, 4.1).

  /** Enters `node` and goes on until a node waits for someone or the flow ends. */
  public async walk(
    op: Operation,
    start: CompiledNode | undefined,
  ): Promise<void> {
    let node = start;
    for (;;) {
      if (!node) {
        op.conclusion = 'approve';
        return;
      }
      const next = await this.enter(op, node);
      if (op.conclusion) return;
      if (next === 'wait') {
        op.position = node.key;
        return;
      }
      node = next.next;
    }
  }

  private async enter(
    op: Operation,
    node: CompiledNode,
  ): Promise<'wait' | { readonly next: CompiledNode | undefined }> {
    switch (node.type) {
      case 'plugin': {
        const plugin = this.ctx.options.extensions?.nodeTypes.get(
          node.pluginType,
        );
        const row = await this.ctx.store.createNodeRun(
          op,
          node,
          'active',
          null,
          plugin ? undefined : { missingAtEntry: true },
        );
        await this.ctx.store.event(
          op,
          'extension',
          { nodeType: node.pluginType, nodeRunId: String(row.id) },
          undefined,
          node.key,
          row,
          null,
        );
        if (!plugin) return 'wait';
        await this.ctx.hooks.afterEnter(op, node, row);
        if (this.ctx.options.simulateNodes && !plugin.container) return 'wait';
        const context = await this.pluginContext(op, row, node.compiled);
        const result = await plugin.enter(context);
        if (result.kind === 'wait') return 'wait';
        await this.settlePlugin(op, context, result);
        return { next: nodeAfter(op.model, node.key) };
      }
      case 'branch': {
        const choice = chooseBranch(node, await this.scope(op, node.stepKeys));
        const nodeRun = await this.ctx.store.createNodeRun(
          op,
          node,
          'completed',
          choice.branch?.key ?? null,
        );
        await this.ctx.store.event(
          op,
          'branch',
          {
            branch: choice.branch?.key ?? null,
            ...(choice.errors.length
              ? { errors: choice.errors as unknown as JsonObject[string] }
              : {}),
          },
          undefined,
          node.key,
          nodeRun,
        );
        return {
          next: choice.branch?.nodes[0] ?? nodeAfter(op.model, node.key),
        };
      }
      case 'cc': {
        const nodeRun = await this.ctx.store.createNodeRun(
          op,
          node,
          'completed',
          null,
        );
        const users = await this.arriving(op, node, nodeRun);
        for (const userId of users)
          await this.ctx.store.createTask(op, nodeRun, node.key, {
            kind: 'cc',
            assigneeId: userId,
            status: 'unread',
          });
        await this.ctx.store.event(op, 'cc', { users }, undefined, node.key);
        await this.ctx.hooks.afterEnter(op, node, nodeRun);
        await this.ctx.hooks.afterLeave(op, node, nodeRun, 'approved');
        return { next: nodeAfter(op.model, node.key) };
      }
      default:
        return this.enterWork(op, node);
    }
  }

  public emptyPolicy(model: FlowModel): string {
    return (
      model.settings.onEmpty ??
      this.ctx.options.extensions?.defaultEmpty ??
      'fail'
    );
  }
  private async enterWork(
    op: Operation,
    node: WorkNode,
    containerRunId?: string,
  ): Promise<'wait' | { readonly next: CompiledNode | undefined }> {
    const nodeRun = await this.ctx.store.createNodeRun(
      op,
      node,
      'active',
      null,
      containerRunId ? { containerRunId } : undefined,
    );
    const people = await this.arriving(op, node, nodeRun);
    if (people.length === 0) {
      const policy = this.ctx.options.extensions?.empty.get(
        this.emptyPolicy(op.model),
      );
      if (policy) return policy(this.ctx.kernel, op, node, nodeRun);
      if (this.emptyPolicy(op.model) !== 'fail')
        fail('FEATURE_UNAVAILABLE', 'Missing empty assignee policy.');
      // `nodeName` is the version's message key; `stepName` is what a person reads, in the requester's language.
      const stepName = readableStepName(op.model, node, op.actor.locale);
      fail(
        'NO_ASSIGNEE',
        `Step "${stepName}" has no active assignees. Check role members or copy the version to configure people.`,
        { nodeKey: node.key, nodeName: node.name ?? node.key, stepName },
      );
    }
    const entry = this.evaluate(
      node,
      people.map((userId, i) => ({
        id: String(i + 1),
        userId,
        order: i + 1,
        state: 'inactive',
      })),
    );
    const activate = new Set(entry.kind === 'continue' ? entry.activate : []);
    const initial = people.filter((_, i) => activate.has(String(i + 1)));
    const auto = new Map<string, AutoDecision | undefined>();
    for (const id of initial) auto.set(id, await this.autoReason(op, node, id));
    const rules = await this.ctx.transitions.seatRules(
      op.db,
      initial.filter((id) => !auto.get(id)),
      op.now,
    );
    const vacant = new Map<string, string>();
    for (const [index, userId] of people.entries()) {
      const pending = auto.has(userId);
      const seat =
        pending && !auto.get(userId)
          ? await this.resolveSeat(op, node, userId, rules.get(userId))
          : { assigneeId: userId };
      const task = await this.ctx.store.createTask(op, nodeRun, node.key, {
        ...seat,
        kind: 'main',
        status: !pending
          ? 'waiting'
          : seat.assigneeId === null
            ? 'unassigned'
            : 'pending',
        ...(isSequential(node) ? { seq: index + 1 } : {}),
      });
      await this.recordSeat(op, task, userId, seat);
      if (seat.assigneeId === null && seat.attemptedUserId)
        vacant.set(String(task.id), seat.attemptedUserId);
    }
    await this.ctx.hooks.afterEnter(op, node, nodeRun, vacant);
    return (await this.autoProcess(op, nodeRun, node, null, auto))
      ? { next: nodeAfter(op.model, node.key) }
      : 'wait';
  }

  private async resolveSeat(
    op: Operation,
    node: WorkNode,
    owner: string,
    rule?: unknown,
  ): Promise<Seat> {
    const handler = this.ctx.options.extensions?.seatResolver?.resolveSeat;
    if (!handler) {
      return { assigneeId: owner };
    }
    return handler(this.ctx.kernel, op, node, owner, rule);
  }

  private async recordSeat(
    op: Operation,
    task: TaskRow,
    owner: string,
    seat: Seat,
  ): Promise<void> {
    const handler = this.ctx.options.extensions?.seatResolver?.recordSeat;
    if (!handler) {
      return;
    }
    return handler(this.ctx.kernel, op, task, owner, seat);
  }

  /**
   * Settles the pending tasks that need nobody (section 3.4 step 4), activates the next person in a sequential countersign, and
   * completes the node when its rule is met. Returns whether the node completed.
   */
  private async autoProcess(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
    rejectionComment: string | null = null,
    initialAuto?: ReadonlyMap<string, AutoDecision | undefined>,
  ): Promise<boolean> {
    for (;;) {
      const tasks = await this.ctx.store.nodeTasks(op.db, nodeRun);
      const verdict = this.evaluate(node, seatsOf(tasks));
      if (verdict.kind === 'pass') {
        await this.completeNode(op, nodeRun, node);
        return true;
      }
      if (verdict.kind === 'fail') {
        if (nodeRun.ext?.containerRunId) {
          await this.ctx.store.cancelOpen(op, nodeRun);
          await this.ctx.store.finishNodeRun(
            op,
            nodeRun,
            'completed',
            'rejected',
          );
          await this.ctx.hooks.afterLeave(op, node, nodeRun, 'rejected');
          return true;
        }
        op.conclusion = 'reject';
        op.conclusionComment = rejectionComment;
        op.leaving = { node, run: nodeRun, outcome: 'rejected' };
        return false;
      }
      let changed = false;
      for (const task of tasks) {
        if (
          task.kind !== 'main' ||
          task.status !== 'pending' ||
          !task.assigneeId ||
          this.ctx.options.extensions?.seatResolver?.independent?.(task)
        )
          continue;
        const auto = initialAuto?.has(task.assigneeId)
          ? initialAuto.get(task.assigneeId)
          : await this.autoReason(op, node, task.assigneeId);
        if (!auto) continue;
        await this.ctx.store.updateTask(op, task, {
          status: node.type === 'approve' ? 'approved' : 'done',
          auto: auto.reason,
          comment: auto.comment,
          actedAt: op.now,
        });
        op.action = {
          type: 'auto_approve',
          comment: auto.comment,
          actorId: null,
        };
        await this.ctx.store.event(
          op,
          'auto_approve',
          {
            reason: auto.reason,
            ...(auto.from ? { from: auto.from } : {}),
          },
          task,
          undefined,
          undefined,
          null,
        );
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          'autoApprove',
          auto.comment,
          { requestId: '' },
          auto.reason as AutoAction,
        );
        changed = true;
        break;
      }
      initialAuto = undefined;
      if (changed) continue;
      const ids = new Set(verdict.activate);
      const next = tasks.filter(
        (task) => task.status === 'waiting' && ids.has(String(task.id)),
      );
      if (!next.length) return false;
      for (const task of next) await this.activate(op, node, task);
    }
  }

  public completion(
    node: CompiledNode | undefined,
    tasks: readonly TaskRow[],
  ): Pick<NodeContext<object>['node'], 'policy' | 'verdict'> {
    if (node?.type !== 'approve' && node?.type !== 'handle') return {};
    return {
      policy: this.policy(node),
      verdict: this.evaluate(node, seatsOf(tasks)),
    };
  }
  public policy(node: WorkNode): ReturnType<typeof nodePolicy> {
    return nodePolicy(
      node,
      this.ctx.options.extensions ? [this.ctx.options.extensions.policies] : [],
    );
  }

  public evaluate(node: WorkNode, seats: readonly PolicySeat[]): Verdict {
    const { name, settings } = this.policy(node);
    const policy =
      this.ctx.options.extensions?.policies.get(name) ??
      corePolicies.find((p) => p.name === name);
    if (!policy)
      fail('FEATURE_UNAVAILABLE', 'Missing completion policy ' + name);
    return policy.evaluate(seats, settings);
  }

  private async autoReason(
    op: Operation,
    node: WorkNode,
    userId: string,
  ): Promise<AutoDecision | undefined> {
    const { settings } = op.model;
    if (settings.onApplicant === 'autoApprove' && userId === op.run.initiatorId)
      return { reason: 'applicant', comment: null };
    for (const {
      run: decide,
    } of this.ctx.options.extensions?.decisions.values() ?? []) {
      const result = await decide(this.ctx.kernel, op, node, userId);
      if (result) return result;
    }
    return undefined;
  }

  private async activate(
    op: Operation,
    node: WorkNode,
    next: TaskRow,
  ): Promise<void> {
    const userId = next.assigneeId;
    if (
      !userId ||
      next.fromTaskId != null ||
      (await this.autoReason(op, node, userId)) ||
      // A person deactivated after the node was entered is no longer resolved as an approver, so their rules do not
      // apply: the seat stays theirs, for an administrator to hand over.
      !(await this.ctx.options.people.isActive(userId, op.db))
    ) {
      await this.ctx.store.updateTask(op, next, { status: 'pending' });
    } else {
      const seat = await this.resolveSeat(
        op,
        node,
        userId,
        (await this.ctx.transitions.seatRules(op.db, [userId], op.now)).get(
          userId,
        ),
      );
      await this.ctx.store.updateTask(op, next, {
        assigneeId: seat.assigneeId,
        seat: seat.seat ?? null,
        status: seat.assigneeId === null ? 'unassigned' : 'pending',
      });
      await this.recordSeat(op, next, userId, seat);
    }
  }

  private async completeNode(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
  ): Promise<void> {
    await this.ctx.store.cancelOpen(op, nodeRun);
    await this.ctx.store.finishNodeRun(
      op,
      nodeRun,
      'completed',
      node.type === 'approve' ? 'approved' : 'done',
    );
    await this.ctx.hooks.afterLeave(op, node, nodeRun, 'approved');
  }

  public async settleNode(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
    rejectionComment: string | null = null,
  ): Promise<void> {
    const settled = await this.autoProcess(op, nodeRun, node, rejectionComment);
    if (!nodeRun.ext?.containerRunId) {
      if (settled) return this.walk(op, nodeAfter(op.model, node.key));
      op.position = node.key;
      return;
    }
    if (settled) await this.finishChild(op, nodeRun);
  }
  public async finishChild(
    op: Operation,
    child: NodeRunRow,
    /** Where the child returned the document, which closes the container. */
    returnedTo?: string,
  ): Promise<void> {
    const id = child.ext?.containerRunId;
    if (!id) return;
    const parent = await this.ctx.store.nodeRun(op.db, id);
    const node = op.model.places.get(parent.nodeKey)?.node;
    const plugin = this.ctx.options.extensions?.nodeTypes.get(parent.nodeType);
    if (
      node?.type !== 'plugin' ||
      !plugin?.container ||
      parent.status !== 'active' ||
      String(parent.runId) !== String(op.run.id)
    )
      fail('FEATURE_UNAVAILABLE', 'Missing active container.');
    const context = await this.pluginContext(op, parent, node.compiled);
    if (returnedTo !== undefined) {
      await this.cancelChildren(op, parent);
      await this.ctx.store.finishNodeRun(op, parent, 'cancelled', null);
      if (!this.ctx.options.simulateNodes)
        await plugin.leave?.(context, 'cancelled');
      await this.ctx.hooks.afterLeave(
        op,
        node,
        parent,
        'cancelled',
        returnedTo,
      );
      return;
    }
    const result = await plugin.container.onChildSettle(
      context,
      await this.ctx.store.nodeRun(op.db, child.id),
    );
    if (result.kind === 'wait') return;
    await this.settlePlugin(op, context, result);
    if (!op.conclusion)
      await this.walk(op, nodeAfter(op.model, parent.nodeKey));
  }

  /** Replace the holder of a seat, retaining its position and reparenting dependent tasks atomically. */
  public async replaceTask(
    op: Operation,
    task: TaskRow,
    userId: string,
    comment: string | null,
    nodeRun: NodeRunRow,
    change: {
      event: EventAction;
      hook: HookAction;
      status: 'transferred' | 'cancelled';
      before: boolean;
      precheck?: boolean;
      replacements?: Map<string, Id>;
      data?: JsonObject;
      notify?: () => void;
    },
  ): Promise<JsonObject | void> {
    if (userId === task.assigneeId)
      fail('INVALID_ASSIGNEE', 'The task is already theirs.');
    const node = op.model.places.get(task.nodeKey)?.node;
    if (node?.type !== 'approve' && node?.type !== 'handle')
      fail('ACTION_NOT_ALLOWED', 'This node does not allow transfer.');
    const input = { requestId: '', userId };
    const hookAction = change.hook;
    const set = change.before
      ? await this.ctx.taskActions.beforeTaskAction(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
          !!change.precheck,
        )
      : {};
    if (change.precheck) return set;
    op.action = {
      type: change.status === 'cancelled' ? change.hook : change.event,
      comment,
      actorId: op.actor.id,
    };
    await this.ctx.store.updateTask(op, task, {
      status: change.status,
      comment,
      actedAt: op.now,
    });
    const created = await this.ctx.store.createTask(op, nodeRun, task.nodeKey, {
      kind: task.kind,
      assigneeId: userId,
      status: task.status,
      seq: task.seq,
      parentTaskId: task.parentTaskId,
      completionMode: task.completionMode,
      fromTaskId: task.id,
    });
    change.replacements?.set(String(task.id), created.id);
    await op.db.repository<TaskRow>(COLLECTIONS.tasks).updateMany({
      filter: { parentTaskId: task.id },
      values: { parentTaskId: created.id },
    });
    await this.ctx.store.event(
      op,
      change.event,
      {
        from: task.assigneeId,
        ...change.data,
        to: userId,
        comment,
        newTaskId: String(created.id),
      },
      task,
    );
    change.notify?.();
    await this.ctx.hooks.afterAct(
      op,
      node,
      nodeRun,
      task,
      hookAction,
      comment,
      input,
    );
  }

  public unavailable(nodeKey: string, index: number, error: unknown): never {
    throw new ApprovalFlowsError(
      'ASSIGNEE_UNAVAILABLE',
      'Could not resolve condition ' + (index + 1),
      {
        nodeKey,
        index,
        code:
          error instanceof Error && 'code' in error
            ? String(error.code)
            : 'RESOLUTION_FAILED',
      },
    );
  }
  public async resolveAssignees(
    db: DatabaseConnection,
    model: FlowModel,
    node: WorkNode,
    values: Readonly<Record<string, unknown>>,
    initiatorId: string,
  ): Promise<string[]> {
    const people = await this.ctx.data.snapshot(
      model,
      initiatorId,
      [],
      node,
      db,
    );
    const plan = people.plans?.get(node.key);
    if (!plan) return this.limit(this.assigneesOf(people, node));
    return (
      await this.resolvePlan(plan, node, db, people.active, values, initiatorId)
    ).assignees;
  }

  private async resolvePlan(
    plan: PlanItem[],
    node: WorkNode | CompiledCcNode,
    db: DatabaseConnection,
    active: ReadonlySet<string>,
    values: Readonly<Record<string, unknown>>,
    subjectId: string,
  ) {
    const applicant = plan.some((item) =>
      item.needs?.variables?.some((path) => path.startsWith('applicant.')),
    )
      ? await this.ctx.store.user(db, subjectId)
      : undefined;
    return this.evaluatePlan(
      plan,
      node.key,
      db,
      active,
      values,
      subjectId,
      applicant,
    );
  }

  private async arriving(
    op: Operation,
    node: WorkNode | CompiledCcNode,
    run: NodeRunRow,
  ): Promise<string[]> {
    const plan = op.people.plans?.get(node.key);
    if (!plan) return this.limit(this.assigneesOf(op.people, node));
    const values = JSON.parse(
      (await this.ctx.transitions.documentOf(op)).data,
    ) as JsonObject;
    const subjectId = op.run.initiatorId;
    const { inputs, assignees, traces } = await this.resolvePlan(
      plan,
      node,
      op.db,
      op.people.active,
      values,
      subjectId,
    );
    // Persist only identifiers for people fields, never cached display names.
    for (const [path, value] of Object.entries(inputs)) {
      const [root, field, ...rest] = path.split('.');
      if (
        root === 'values' &&
        !rest.length &&
        op.model.documentModel.properties[field]?.source?.target === 'users'
      ) {
        inputs[path] = (Array.isArray(value) ? value : [value]).flatMap(
          (person: unknown) => {
            const id =
              person && typeof person === 'object' && 'id' in person
                ? person.id
                : person;
            return typeof id === 'number' || typeof id === 'string'
              ? [String(id)]
              : [];
          },
        );
      }
    }
    await this.ctx.store.event(
      op,
      'resolve',
      {
        attempt: run.attempt,
        conditions: plan.map((item) => item.condition),
        variables: inputs,
        assignees,
        // How each condition found its people with the organization as it was, for the approval's record.
        ...(traces.length ? { traces } : {}),
        ...(plan.some((item) => item.needs?.subject) ? { subjectId } : {}),
        ...(!assignees.length && node.type !== 'cc'
          ? { empty: this.emptyPolicy(op.model) }
          : {}),
      } as unknown as JsonObject,
      undefined,
      node.key,
      run,
      null,
    );
    return assignees;
  }
  public async evaluatePlan(
    plan: PlanItem[],
    nodeKey: string,
    db: DatabaseConnection,
    active: ReadonlySet<string>,
    values: Readonly<Record<string, unknown>>,
    subjectId: string,
    applicant: Record<string, unknown> | undefined,
  ): Promise<{
    inputs: Record<string, unknown>;
    assignees: string[];
    traces: AssigneeTrace[];
  }> {
    const inputs: Record<string, unknown> = {};
    const traces: AssigneeTrace[] = [];
    const ids = new Set<string>();
    for (const [index, { condition, needs, ids: fixed }] of plan.entries()) {
      try {
        const variables: Record<string, unknown> = {};
        for (const path of needs?.variables ?? []) {
          const parts = path.split('.');
          let source: unknown = { values, applicant };
          let target = variables;
          for (const [i, key] of parts.entries()) {
            if (
              !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key) ||
              key === 'constructor' ||
              key === 'prototype'
            )
              throw new Error('Invalid path');
            source =
              source && typeof source === 'object' && Object.hasOwn(source, key)
                ? Reflect.get(source, key)
                : null;
            if (i === parts.length - 1) {
              target[key] = structuredClone(source);
              inputs[path] = source;
            } else target = (target[key] ??= {}) as Record<string, unknown>;
          }
        }
        if (fixed) {
          for (const id of fixed) if (active.has(id)) ids.add(id);
          continue;
        }
        const { userIds, conditions } =
          await this.ctx.options.people.scopes!.explain([condition], {
            connection: db,
            subjectId,
            variables,
          });
        for (const id of userIds) ids.add(id);
        const steps = conditions[0]?.trace;
        if (steps) traces.push({ condition: index, steps, userIds });
      } catch (error) {
        this.unavailable(nodeKey, index, error);
      }
    }
    const assignees = this.limit([...ids]);
    return { inputs, assignees, traces };
  }
  private limit(ids: string[]): string[] {
    if (ids.length > 500)
      fail('ASSIGNEE_LIMIT', 'A step cannot have more than 500 people.');
    return ids;
  }
  public assigneesOf(
    people: PeopleSnapshot,
    node: WorkNode | CompiledCcNode,
  ): string[] {
    return (people.scopes.get(node.key) ?? []).filter((id) =>
      people.active.has(id),
    );
  }
}
