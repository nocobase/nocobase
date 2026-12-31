import { checkPersonFields } from '../documents/relations.js';
import type { ApprovalExtensionRegistry } from '../spi.js';
import { seatsOf } from './policies.js';

import type { DatabaseConnection } from '@nocobase/db';
import {
  type JsonObject,
  type LifecycleTransaction,
} from '@nocobase/lifecycle';

import type {
  ActContext,
  AutoAction,
  BaseContext,
  LeaveContext,
  NodeContext,
  UserRef,
} from '../../shared/hooks.js';
import type { NodeHookPhase } from '../../shared/definition/node-types.js';
import { COLLECTIONS } from '../../shared/names.js';
import { hookCanSetField } from '../code/hook-set.js';
import { hasHook, isHookFile } from '../code/hooks.js';
import type { FlowModel } from '../compiler/index.js';
import { fieldChanges } from '../documents/changes.js';
import {
  checkValues,
  numericDocumentValues,
  storedDocumentValues,
} from '../documents/fields.js';
import type { DocumentFields, DocumentRow } from '../documents/lifecycle.js';
import { userRefs } from '../documents/users.js';

import {
  sameId,
  type NodeRunRow,
  type RunRow,
  type TaskRow,
  type TaskStatus,
} from './rows.js';

import { isOpen } from './store.js';
import { modelText } from './titles.js';
import {
  type EngineActor,
  type HookAction,
  type HookedNode,
  type Operation,
  type Prepared,
  type TaskActionInput,
  type WorkNode,
} from './types.js';

import type { EngineContext } from './context.js';
const HOOK_ACTIONS: Readonly<Record<string, string>> = {
  approved: 'approve',
  rejected: 'reject',
  done: 'done',
  returned: 'return',
  transferred: 'transfer',
};

function hookTaskStatus(
  task: TaskRow,
  extensions: ApprovalExtensionRegistry | undefined,
): string {
  if (task.auto) return 'autoApprove';
  if (Object.hasOwn(HOOK_ACTIONS, task.status))
    return HOOK_ACTIONS[task.status];
  for (const handler of extensions?.taskActions.values() ?? [])
    for (const [action, status] of Object.entries(handler.hookActions ?? {}))
      if (status === task.status) return action;
  return task.status;
}

const ballotStatus: Partial<Record<HookAction, TaskStatus>> = {
  done: 'done',
  approve: 'approved',
  autoApprove: 'approved',
  reject: 'rejected',
};

export class EngineHooks {
  public constructor(private readonly ctx: EngineContext) {}
  public hooksEnabled(model: FlowModel): boolean {
    return (
      this.ctx.options.hookRuntime !== undefined &&
      [...model.files.keys()].some(isHookFile)
    );
  }

  private async hookContext(
    db: DatabaseConnection,
    document: DocumentRow,
    model: FlowModel,
    actor: EngineActor,
    now: Date,
    run: number,
    automatic = false,
  ): Promise<
    Pick<
      BaseContext<object>,
      'document' | 'actor' | 'now' | 'locale' | 'idempotencyKey'
    >
  > {
    const system = automatic || actor.id === 'system';
    const refs = await userRefs(
      db,
      system ? [document.applicantId] : [document.applicantId, actor.id],
    );
    const applicant = refs.get(document.applicantId)!;
    const actorRef = system ? { system: true as const } : refs.get(actor.id)!;
    return {
      document: {
        id: String(document.id),
        title: document.title,
        refKey: document.refKey,
        documentNo: document.documentNo ?? null,
        applicant,
        status: document.status,
        version: model.versionNo,
        run,
      },
      actor: actorRef,
      locale: actor.locale ?? 'en-US',
      now: now.toISOString(),
      idempotencyKey: '',
    };
  }

  public async intercept(
    tx: LifecycleTransaction,
    prepared: Prepared,
    document: DocumentRow,
    options: {
      key: string | null;
      moment: 'beforeStart' | 'beforeAct';
      column: string;
      previous: JsonObject;
      edited: JsonObject;
      initialValues: JsonObject;
      run: number;
      now: Date;
      extra: object;
      suffix?: readonly (string | number | null)[];
      canSet: boolean;
      required: boolean;
    },
  ): Promise<JsonObject> {
    const runtime = this.ctx.options.hookRuntime;
    const { model } = prepared;
    if (!runtime || !this.hooksEnabled(model)) return {};
    const db = tx.handle as DatabaseConnection;
    const actor = prepared.actor!;
    const { moment, previous, edited, initialValues, run, extra, column } =
      options;
    const key = options.key;
    const event = key === null ? moment : `node.${key}.${moment}`;
    if (!(await hasHook(model.files, event))) return {};
    const base = await this.hookContext(
      db,
      document,
      model,
      actor,
      options.now,
      run,
    );
    const patch = await runtime.run({
      model,
      db,
      tx,
      budget: this.ctx.hookBudget.getStore(),
      name: event,
      before: true,
      event,
      context: {
        ...base,
        ...extra,
        previous: numericDocumentValues(model, previous),
        values: numericDocumentValues(model, edited),
        initialValues: numericDocumentValues(model, initialValues),
        changes: fieldChanges(previous, edited),
        idempotencyKey: JSON.stringify([
          String(document.id),
          run,
          event,
          key,
          ...(options.suffix ?? []),
        ]),
      },
      async setRefKey() {
        throw new Error('A before hook cannot set a reference.');
      },
      async audit() {
        throw new Error('A before hook cannot write records.');
      },
    });
    if (Object.keys(patch).length === 0) return {};
    try {
      for (const field of Object.keys(patch)) {
        const access = model.access(column, field);
        if (
          !options.canSet ||
          !hookCanSetField(model.documentModel, field, access)
        )
          throw new Error(`A hook cannot set "${field}" in "${column}".`);
      }
      checkValues(model, column, patch, {
        current: edited,
        required: options.required,
      });
    } catch (error) {
      throw runtime.failed(
        { event, approvalKey: model.key, documentId: String(document.id) },
        'set',
        error,
      );
    }
    return storedDocumentValues(model, patch);
  }

  public async startValues(
    tx: LifecycleTransaction,
    prepared: Prepared,
    document: DocumentRow,
    values: JsonObject,
    run?: RunRow,
    preview = false,
    trusted = false,
  ): Promise<JsonObject> {
    const db = tx.handle as DatabaseConnection;
    const { model } = prepared;
    const actor = prepared.actor!;
    const resubmit = document.status === 'returned';
    const column = resubmit ? 'resubmit' : 'start';
    const { previous, edited, snapshots } = await this.ctx.data.edits(
      db,
      model,
      document,
      column,
      actor,
      values,
      true,
      trusted,
    );
    const set = await this.intercept(tx, prepared, document, {
      key: null,
      moment: 'beforeStart',
      column,
      previous,
      edited,
      initialValues: run ? (JSON.parse(run.initialData) as JsonObject) : {},
      run: (run?.seq ?? 0) + 1,
      now: this.ctx.clock(),
      extra: { resubmit },
      canSet: true,
      required: true,
    });
    if (preview) return this.visibleSet(model, column, set);
    const after = { ...edited, ...set };
    await checkPersonFields(db, model, after, snapshots);
    await this.ctx.data.storeValues(db, document, after, model, snapshots);
    return fieldChanges(previous, edited, after);
  }

  public visibleSet(
    model: FlowModel,
    column: string,
    set: JsonObject,
  ): JsonObject {
    return Object.fromEntries(
      Object.entries(set).filter(
        ([field]) => model.access(column, field) !== 'hide',
      ),
    );
  }

  public async post(
    op: Operation,
    nodeKey: string | null,
    moment:
      'afterStart' | 'afterEnter' | 'afterAct' | 'afterLeave' | 'afterEnd',
    extra: object,
    identity: readonly (string | number | null)[] = [],
    system = false,
  ): Promise<void> {
    const runtime = this.ctx.options.hookRuntime;
    if (!runtime || !this.hooksEnabled(op.model)) return;
    const event = nodeKey === null ? moment : `node.${nodeKey}.${moment}`;
    if (!(await hasHook(op.model.files, event))) return;
    const document = await this.ctx.transitions.documentOf(op);
    const base = await this.hookContext(
      op.db,
      document,
      op.model,
      op.actor,
      op.now,
      op.run.seq,
      system,
    );
    await runtime.run({
      model: op.model,
      db: op.db,
      tx: op.tx,
      budget: this.ctx.hookBudget.getStore(),
      name: event,
      before: false,
      event,
      context: {
        ...base,
        ...extra,
        document: { ...base.document, refKey: op.document!.refKey },
        idempotencyKey: JSON.stringify([
          String(document.id),
          op.run.seq,
          event,
          nodeKey,
          ...identity,
        ]),
        values: numericDocumentValues(
          op.model,
          JSON.parse(document.data) as JsonObject,
        ),
        initialValues: numericDocumentValues(
          op.model,
          JSON.parse(op.run.initialData) as JsonObject,
        ),
        changes: op.changes ?? {},
      },
      writeBackValues: JSON.parse(document.data) as JsonObject,
      recordWriteBack: async (results) => {
        if (!results.length) return;
        const writeBackResults = [
          ...(op.document?.writeBackResults ?? []),
          ...results,
        ];
        await op.db
          .repository<DocumentFields>(COLLECTIONS.documents)
          .updateMany({
            filter: { id: document.id },
            values: { writeBackResults },
          });
        op.document = { ...op.document!, writeBackResults };
      },
      setRefKey: async (refKey) => {
        await op.db
          .repository<DocumentFields>(COLLECTIONS.documents)
          .updateMany({
            filter: { id: document.id },
            values: { refKey },
          });
        op.document = { ...op.document!, refKey };
        // Tasks are created before node hooks run. Keep that node's pending
        // notices in step with its writes, preserving earlier nodes' snapshots.
        for (const [index, notice] of op.notices.entries())
          if (notice.nodeKey === nodeKey)
            op.notices[index] = {
              ...notice,
              document: { ...notice.document, refKey },
            };
      },
      audit: async (data, action = 'hook_write') => {
        await this.ctx.store.event(
          op,
          action,
          { ...data, event },
          undefined,
          nodeKey ?? undefined,
          undefined,
          op.actor.id,
        );
      },
    });
  }

  private nodeContext(
    op: Operation,
    node: HookedNode,
    nodeRun: NodeRunRow,
    tasks: readonly TaskRow[],
    refs: ReadonlyMap<string, UserRef>,
    vacant: Map<string, string> = new Map<string, string>(),
  ): Pick<NodeContext<object>, 'round' | 'assignees'> & {
    node: Omit<NodeContext<object>['node'], 'type'> & { type: string };
  } {
    const replaced = new Set(
      tasks.flatMap((task) =>
        task.fromTaskId == null ? [] : [String(task.fromTaskId)],
      ),
    );
    const assignees = tasks.flatMap((task) => {
      const attempted = vacant.get(String(task.id));
      const id = task.assigneeId ?? attempted;
      if (!id || replaced.has(String(task.id))) return [];
      return [
        {
          ...refs.get(id)!,
          ...this.ctx.options.extensions?.seatResolver?.hookFields?.(
            task.seat ? refs.get(task.seat.ownerId)! : null,
          ),
          vacant: attempted !== undefined,
        },
      ];
    });
    return {
      node: {
        key: node.key,
        type: node.type === 'plugin' ? node.pluginType : node.type,
        name: modelText(op.model, node.name, op.actor.locale),
        ...this.ctx.progression.completion(node, tasks),
      },
      round: nodeRun.attempt,
      assignees,
    };
  }

  public async hasNodeHook(
    model: FlowModel,
    key: string,
    moment: NodeHookPhase,
  ): Promise<boolean> {
    const node = model.places.get(key)?.node;
    if (
      node?.type === 'plugin' &&
      !this.ctx.options.extensions?.nodeTypes
        .get(node.pluginType)
        ?.hooks?.some((phase) => phase === moment)
    )
      return false;
    return (
      this.hooksEnabled(model) &&
      (await hasHook(model.files, `node.${key}.${moment}`))
    );
  }

  public async afterEnter(
    op: Operation,
    node: HookedNode,
    nodeRun: NodeRunRow,
    vacant: Map<string, string> = new Map<string, string>(),
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterEnter'))) return;
    const tasks = await this.ctx.store.nodeTasks(op.db, nodeRun);
    const refs = await userRefs(op.db, [
      ...tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
      ...vacant.values(),
    ]);
    await this.post(
      op,
      node.key,
      'afterEnter',
      this.nodeContext(op, node, nodeRun, tasks, refs, vacant),
      [nodeRun.attempt],
    );
  }

  public async afterLeave(
    op: Operation,
    node: HookedNode,
    nodeRun: NodeRunRow,
    /** A plugin step's own outcome, besides those of the other steps. */
    outcome: string,
    target?: string,
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterLeave'))) return;
    const tasks = await this.ctx.store.nodeTasks(op.db, nodeRun);
    const refs = await userRefs(
      op.db,
      tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
    );
    const actions: LeaveContext<object>['actions'] = tasks
      .filter((task) => task.kind !== 'cc')
      .map((task) => ({
        user: task.assigneeId === null ? null : refs.get(task.assigneeId)!,
        action: hookTaskStatus(task, this.ctx.options.extensions),
        comment: task.comment,
        at: task.actedAt === null ? null : new Date(task.actedAt).toISOString(),
        auto: (task.auto ?? false) as AutoAction,
        status: task.status === 'cancelled' ? 'cancelled' : 'done',
      }));
    await this.post(
      op,
      node.key,
      'afterLeave',
      {
        ...this.nodeContext(op, node, nodeRun, tasks, refs),
        outcome,
        actions,
        ...(target === undefined ? {} : { target: { node: target } }),
      },
      [nodeRun.attempt],
    );
  }

  /** The task status an extension's hook action closes a task with. */
  private extensionStatus(action: HookAction): TaskStatus | undefined {
    for (const handler of this.ctx.options.extensions?.taskActions.values() ??
      []) {
      const status = handler.hookActions?.[action];
      if (status) return status;
    }
    return undefined;
  }

  public async actContext(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow | undefined,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    auto: ActContext<object>['auto'] = false,
  ): Promise<object> {
    const named =
      op.taskAction === undefined
        ? undefined
        : this.ctx.options.extensions?.taskActions
            .get(op.taskAction)
            ?.people?.(input);
    const tasks = await this.ctx.store.nodeTasks(op.db, nodeRun);
    const replaced = new Set(
      tasks.flatMap((item) =>
        item.fromTaskId == null ? [] : [String(item.fromTaskId)],
      ),
    );
    const active = tasks.filter((item) => !replaced.has(String(item.id)));
    const refs = await userRefs(op.db, [
      ...tasks.flatMap((item) => [item.assigneeId, item.seat?.ownerId]),
      input.userId,
      ...(named ?? []),
    ]);
    const user = (id: string | null) => (id === null ? null : refs.get(id)!);
    const current = task && active.find((item) => sameId(task.id, item.id));
    const status = ballotStatus[action] ?? this.extensionStatus(action);
    const verdict = this.ctx.progression.evaluate(
      node,
      seatsOf(
        active.map((item) =>
          task && status && sameId(item.id, task.id)
            ? { ...item, status }
            : item,
        ),
      ),
    );
    const completes =
      action === 'return' ||
      (!task && auto === 'empty') ||
      verdict.kind !== 'continue';
    const parent =
      task?.parentTaskId == null
        ? undefined
        : tasks.find((item) => sameId(item.id, task.parentTaskId));
    const context = this.nodeContext(op, node, nodeRun, tasks, refs);
    return {
      ...context,
      node: { ...context.node, verdict },
      task: {
        id: task === undefined ? '' : String(task.id),
        user: user(task?.assigneeId ?? null),
        ...this.ctx.options.extensions?.seatResolver?.hookFields?.(
          user(task?.seat?.ownerId ?? null),
        ),
        kind: task?.kind ?? 'main',
        ...(task?.seq == null ? {} : { order: task.seq }),
        ...(parent?.assigneeId ? { addedBy: user(parent.assigneeId) } : {}),
      },
      action,
      comment,
      ...(input.target === undefined &&
      input.userId === undefined &&
      named === undefined
        ? {}
        : {
            target: {
              ...(input.target === undefined ? {} : { node: input.target }),
              ...(input.userId === undefined
                ? {}
                : { user: user(input.userId) }),
              ...(named === undefined
                ? {}
                : { users: [...new Set(named)].map(user) }),
            },
          }),
      progress: {
        total: active.length,
        approved: active.filter(
          (item) => item.status === 'approved' || item.status === 'done',
        ).length,
        pending: active.filter(isOpen).length,
      },
      completes,
      ...this.ctx.options.extensions?.actionViews.hookFields?.(
        task,
        active,
        refs,
      ),
      auto: current?.auto ?? auto,
    };
  }

  public async afterAct(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow | undefined,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    auto: ActContext<object>['auto'] = false,
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterAct'))) return;
    await this.post(
      op,
      node.key,
      'afterAct',
      await this.actContext(
        op,
        node,
        nodeRun,
        task,
        action,
        comment,
        input,
        auto,
      ),
      [nodeRun.attempt, task ? String(task.id) : null, action, op.run.revision],
      auto !== false,
    );
  }

  public async endHooks(
    op: Operation,
    outcome: 'approved' | 'rejected' | 'withdrawn' | 'terminated',
    comment: string | null,
  ): Promise<void> {
    if (!this.hooksEnabled(op.model)) return;
    op.document = await this.ctx.data.documentRow(
      op.db,
      String(op.run.documentId),
    );
    await this.post(op, null, 'afterEnd', { outcome, comment });
  }
}
