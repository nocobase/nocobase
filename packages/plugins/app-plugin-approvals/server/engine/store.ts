import { createHash } from 'node:crypto';
import { canonical } from '../../shared/definition/canonical.js';
import type { DocumentFields } from '../documents/lifecycle.js';
import type { DatabaseConnection, RepositoryFilter } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';

import {
  COLLECTIONS,
  USER_COLLECTION,
  lifecycleDefinitionName,
} from '../../shared/names.js';
import type { CompiledNode } from '../compiler/index.js';

import {
  OPEN_TASK_STATUSES,
  type AutoReason,
  type EventAction,
  type EventRow,
  type NodeRunRow,
  type RunRow,
  type TaskKind,
  type TaskRow,
  type TaskStatus,
} from './rows.js';

import { type Id, type EngineOptions, type Operation } from './types.js';
import { type ApprovalKernel } from './kernel.js';
import { fail } from './errors.js';

export const isOpen = (task: TaskRow): boolean =>
  OPEN_TASK_STATUSES.includes(task.status);

/** A new document's row. */
export function newDocument(input: {
  readonly approvalKey: string;
  readonly data: string;
  readonly title: string;
  readonly refKey: string | null;
  readonly applicantId: string;
  readonly now: Date;
}): Omit<DocumentFields, 'id'> {
  return {
    approvalKey: input.approvalKey,
    data: input.data,
    refKey: input.refKey,
    applicantId: input.applicantId,
    versionId: null,
    runId: null,
    status: 'draft' as const,
    statusChangedAt: null,
    lifecycleVersion: 0,
    lifecycle: lifecycleDefinitionName(),
    title: input.title,
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export function requestDigest(intent: object): string {
  return createHash('sha256')
    .update(JSON.stringify(canonical(intent)))
    .digest('hex');
}

export class EngineStore {
  public constructor(
    private readonly options: EngineOptions,
    private readonly notice: ApprovalKernel['notice'],
  ) {}

  public async hydrateTasks<T extends Pick<TaskRow, 'id'>>(
    db: DatabaseConnection,
    tasks: readonly T[],
  ): Promise<Array<T & Pick<TaskRow, 'seat'>>> {
    return this.options.extensions?.seats?.hydrate(db, tasks) ?? [...tasks];
  }

  private async notifyVacancy(
    op: Operation,
    task: TaskRow,
    fact: string,
  ): Promise<void> {
    const recipients = this.options.extensions?.seatResolver?.vacancyRecipients;
    const userIds = recipients ? recipients(task) : [];
    if (userIds) await this.notice(op, 'unassigned', userIds, fact, task);
  }

  public async user(
    db: DatabaseConnection,
    userId: string,
  ): Promise<Record<string, unknown> | undefined> {
    return db
      .repository<Record<string, unknown>>(USER_COLLECTION)
      .findOne({ filter: { id: userId } });
  }

  public async run(db: DatabaseConnection, runId: string): Promise<RunRow> {
    const run = await db
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: runId } });
    if (!run) fail('DOCUMENT_NOT_FOUND', `There is no run ${runId}.`);
    return run;
  }

  public async task(db: DatabaseConnection, taskId: string): Promise<TaskRow> {
    const task = await db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!task)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const [hydrated] = await this.hydrateTasks(db, [task]);
    return hydrated;
  }

  public async nodeRun(db: DatabaseConnection, id: Id): Promise<NodeRunRow> {
    const row = await db
      .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
      .findOne({ filter: { id } });
    if (!row) throw new Error(`There is no node run ${String(id)}.`);
    return row;
  }

  public async tasks(
    db: DatabaseConnection,
    filter: RepositoryFilter<TaskRow>,
  ): Promise<TaskRow[]> {
    const rows = await db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findMany({ filter });
    return this.hydrateTasks(db, rows);
  }

  public async nodeTasks(
    db: DatabaseConnection,
    nodeRun: NodeRunRow,
  ): Promise<TaskRow[]> {
    const rows = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
      filter: { runId: nodeRun.runId, nodeRunId: nodeRun.id },
      sort: (s) => s.field('id').asc(),
    });
    return this.hydrateTasks(db, rows);
  }

  public async createNodeRun(
    op: Operation,
    node: CompiledNode,
    status: 'active' | 'completed',
    outcome: string | null,
    ext?: NodeRunRow['ext'],
  ): Promise<NodeRunRow> {
    const repository = op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns);
    const attempt =
      (await repository.count({
        filter: { runId: op.run.id, nodeKey: node.key },
      })) + 1;
    const values = {
      runId: op.run.id,
      nodeKey: node.key,
      nodeType: node.type === 'plugin' ? node.pluginType : node.type,
      attempt,
      status,
      outcome,
      ...(ext ? { ext } : {}),
      auto: null,
      startedAt: op.now,
      endedAt: status === 'completed' ? op.now : null,
    };
    const { record } = await repository.createOne({ values });
    return { ...values, id: record.id };
  }

  public async finishNodeRun(
    op: Operation,
    nodeRun: NodeRunRow,
    status: 'completed' | 'cancelled',
    outcome: string | null,
    auto: AutoReason | null = null,
    ext?: NodeRunRow['ext'],
  ): Promise<void> {
    await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).updateMany({
      filter: { id: nodeRun.id },
      values: {
        status,
        outcome,
        auto,
        endedAt: op.now,
        ...(ext ? { ext } : {}),
      },
    });
  }

  public async createTask(
    op: Operation,
    nodeRun: NodeRunRow,
    nodeKey: string,
    task: {
      readonly kind: TaskKind;
      readonly assigneeId: string | null;
      readonly status: TaskStatus;
      readonly seat?: TaskRow['seat'];
      readonly seq?: number | null;
      readonly parentTaskId?: Id | null;
      readonly completionMode?: 'decision' | 'opinion' | null;
      readonly fromTaskId?: Id | null;
    },
  ): Promise<TaskRow> {
    const dbValues = {
      runId: op.run.id,
      nodeRunId: nodeRun.id,
      approvalKey: op.run.approvalKey,
      nodeKey,
      kind: task.kind,
      assigneeId: task.assigneeId,
      workStartedAt: task.status === 'pending' ? op.now : null,
      status: task.status,
      auto: null,
      seq: task.seq ?? null,
      parentTaskId: task.parentTaskId ?? null,
      completionMode: task.completionMode ?? null,
      fromTaskId: task.fromTaskId ?? null,
      comment: null,
      actedAt: null,
      createdAt: op.now,
      updatedAt: op.now,
    };
    const { record } = await op.db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .createOne({ values: dbValues });
    const created: TaskRow = {
      ...dbValues,
      seat: task.seat,
      id: record.id,
    };
    await this.options.extensions?.seats?.persist(op.db, created, task, op.now);
    const fact = `${String(record.id)}:${op.run.revision}`;
    if (task.kind === 'cc')
      await this.notice(
        op,
        'cc',
        [task.assigneeId ?? ''].filter(Boolean),
        fact,
        created,
      );
    else if (task.status === 'unassigned')
      await this.notifyVacancy(op, created, fact);
    else if (task.status === 'pending' && task.assigneeId)
      await this.notice(op, 'todo', [task.assigneeId], fact, created);
    return created;
  }

  public async updateTask(
    op: Operation,
    task: TaskRow,
    values: Partial<TaskRow>,
  ): Promise<void> {
    const { seat: _seat, ...dbValues } = values;
    await op.db.repository<TaskRow>(COLLECTIONS.tasks).updateMany({
      filter: { id: task.id },
      values: {
        ...dbValues,
        ...(values.status === 'pending' && task.status !== 'pending'
          ? { workStartedAt: op.now }
          : {}),
        updatedAt: op.now,
      },
    });
    await this.options.extensions?.seats?.persist(op.db, task, values, op.now);
    if (values.status && values.status !== 'pending') {
      const index = op.notices.findIndex(
        (n) =>
          (n.type === 'todo' || n.type === 'unassigned') &&
          n.taskId === String(task.id),
      );
      if (index >= 0) op.notices.splice(index, 1);
    }
    // A seat filled or closed later in the same operation is no longer vacant.
    if (values.status && values.status !== 'unassigned')
      op.vacancyNotices.delete(String(task.id));
    const assignee =
      values.assigneeId === undefined ? task.assigneeId : values.assigneeId;
    if (values.status === 'unassigned' && task.status !== 'unassigned')
      await this.notifyVacancy(
        op,
        { ...task, ...values },
        `${String(task.id)}:${op.run.revision}`,
      );
    if (values.status === 'pending' && task.status !== 'pending' && assignee)
      await this.notice(
        op,
        'todo',
        [assignee],
        `${String(task.id)}:${op.run.revision}`,
        { ...task, ...values },
      );
  }

  public async closeTask(
    op: Operation,
    task: TaskRow,
    status: TaskStatus,
    comment: string | null,
  ): Promise<void> {
    await this.updateTask(op, task, { status, comment, actedAt: op.now });
  }

  /** Cancels the open tasks of a node run, added signers' included. */
  public async cancelOpen(op: Operation, nodeRun: NodeRunRow): Promise<void> {
    for (const task of await this.nodeTasks(op.db, nodeRun))
      if (isOpen(task))
        await this.updateTask(op, task, { status: 'cancelled' });
  }

  public async setRun(op: Operation, values: Partial<RunRow>): Promise<void> {
    await op.db
      .repository<RunRow>(COLLECTIONS.runs)
      .updateMany({ filter: { id: op.run.id }, values });
    op.run = { ...op.run, ...values };
  }

  public async event(
    op: Pick<Operation, 'db' | 'run' | 'actor' | 'now'>,
    action: EventAction,
    data: JsonObject,
    task?: TaskRow,
    nodeKey?: string,
    _nodeRun?: NodeRunRow,
    actorId: string | null = op.actor.id,
  ): Promise<EventRow['id']> {
    const events = op.db.repository<EventRow>(COLLECTIONS.events);
    const extra =
      task && this.options.extensions?.seats?.eventData(task, actorId, action);
    const encoded = JSON.stringify(extra ? { ...data, ...extra } : data);
    const large = Buffer.byteLength(encoded) > 4000;
    const { record } = await events.createOne({
      values: {
        runId: op.run.id,
        nodeKey: nodeKey ?? task?.nodeKey ?? null,
        taskId: task?.id ?? null,
        actorId,
        automated: actorId !== null && op.actor.viaAgent === true,
        action,
        data: large ? '{}' : encoded,
        at: op.now,
      },
    });
    if (large)
      await events.updateMany({
        filter: { id: record.id },
        values: { data: encoded },
      });
    return record.id;
  }
}
