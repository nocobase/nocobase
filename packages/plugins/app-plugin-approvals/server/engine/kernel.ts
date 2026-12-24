import type { NoticeExtension } from '../../shared/notifications/templates.js';

import type { DatabaseConnection, RepositoryFilter } from '@nocobase/db';
import type { JsonObject, LifecycleTransaction } from '@nocobase/lifecycle';

import type { ActContext, LeaveContext } from '../../shared/hooks.js';
import type {
  CompiledCcNode,
  CompiledNode,
  FlowModel,
} from '../compiler/index.js';

import type {
  AutoReason,
  EventAction,
  EventRow,
  NodeRunRow,
  RequestRow,
  RunRow,
  TaskKind,
  TaskRow,
  TaskStatus,
} from './rows.js';

import type {
  Id,
  WorkNode,
  HookAction,
  AutoDecision,
  Seat,
  EngineActor,
  EngineResult,
  EngineOptions,
  ApprovalNoticeType,
  TaskAction,
  TaskActionInput,
  Prepared,
  Operation,
} from './types.js';

export interface ApprovalKernel {
  documentOf(
    op: Operation,
  ): Promise<Readonly<import('../documents/lifecycle.js').DocumentRow>>;
  resolveAssignees(
    db: DatabaseConnection,
    model: FlowModel,
    node: WorkNode,
    values: Readonly<Record<string, unknown>>,
    initiatorId: string,
  ): Promise<readonly string[]>;
  resumeNode(input: {
    nodeRunId: string;
    requestId: string;
    result: Exclude<import('../node-types.js').NodeResult, { kind: 'wait' }>;
  }): Promise<void>;
  startDocument(
    input: import('../node-types.js').PluginStart & {
      /** Link a newly created document before commit. Not repeated on receipt replay. */
      onCreated?: (db: DatabaseConnection, documentId: string) => Promise<void>;
      applicantId: string;
      versionId?: string;
      revision?: number;
      key: string;
      submit: boolean;
      requestId: string;
      values: Readonly<Record<string, unknown>>;
      refKey?: string;
    },
  ): Promise<EngineResult>;
  /** Across all rounds, including approval without a manual action. Use the caller's connection. */
  hasProcessed(db: DatabaseConnection, documentId: string): Promise<boolean>;
  deleteDraft(input: {
    documentId: string;
    source: string;
    /** Runs after the conditional delete, before commit. Throw to roll back both writes. */
    onDelete?: (db: DatabaseConnection) => Promise<void>;
  }): Promise<void>;
  terminateDocument(input: {
    documentId: string;
    source: string;
    reason: string;
    /** The words of `reason` in the applicant's notice, in their language. */
    describe?: (
      reader: import('../node-types.js').NodeReader,
    ) => Promise<string | undefined>;
    requestId: string;
  }): Promise<EngineResult>;
  readonly options: Pick<
    EngineOptions,
    'people' | 'extensions' | 'definitions' | 'database' | 'notifier'
  >;
  events(
    db: DatabaseConnection,
  ): Pick<import('@nocobase/db').Repository<EventRow>, 'findMany'>;
  nodeRecords(
    db: DatabaseConnection,
  ): Pick<import('@nocobase/db').Repository<NodeRunRow>, 'findMany'>;
  readonly beforeTaskAction: (
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    precheck: boolean,
    decision?: boolean,
    required?: boolean,
  ) => Promise<JsonObject>;
  readonly afterAct: (
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow | undefined,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    auto?: ActContext<object>['auto'],
  ) => Promise<void>;
  readonly afterEnter: (
    op: Operation,
    node: WorkNode | CompiledCcNode,
    nodeRun: NodeRunRow,
    vacant?: Map<string, string>,
  ) => Promise<void>;
  readonly afterLeave: (
    op: Operation,
    node: WorkNode | CompiledCcNode,
    nodeRun: NodeRunRow,
    outcome: LeaveContext<object>['outcome'],
    target?: string,
  ) => Promise<void>;
  readonly bump: (
    db: DatabaseConnection,
    run: RunRow,
    revision?: number,
  ) => Promise<RunRow>;
  readonly clock: () => Date;
  readonly closeTask: (
    op: Operation,
    task: TaskRow,
    status: TaskStatus,
    comment: string | null,
  ) => Promise<void>;
  readonly confirmAfterRollback: <T>(
    read: () => Promise<T | undefined>,
    write: () => Promise<T>,
  ) => Promise<T>;
  readonly createTask: (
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
  ) => Promise<TaskRow>;
  readonly documentTransition: (
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    transition: 'withdraw' | 'cancel' | 'terminate',
    check: (op: Operation) => Promise<void>,
    end?: {
      status: 'terminated' | 'withdrawn';
      reason: string | null;
      notify?: (op: Operation) => Promise<void>;
    },
  ) => Promise<EngineResult>;
  readonly event: (
    op: Pick<Operation, 'db' | 'run' | 'actor' | 'now'>,
    action: EventAction,
    data: JsonObject,
    task?: TaskRow,
    nodeKey?: string,
    _nodeRun?: NodeRunRow,
    actorId?: string | null,
  ) => Promise<EventRow['id']>;
  readonly finishNodeRun: (
    op: Operation,
    nodeRun: NodeRunRow,
    status: 'completed' | 'cancelled',
    outcome: string | null,
    auto?: AutoReason | null,
  ) => Promise<void>;
  readonly notice: (
    op: Operation,
    type: ApprovalNoticeType,
    userIds: readonly string[],
    fact: string,
    task?: Pick<TaskRow, 'id' | 'nodeKey' | 'seat'>,
    extension?: NoticeExtension,
  ) => Promise<void>;
  readonly onDocument: (
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    operation: string,
    work: (op: Operation) => Promise<JsonObject>,
    effect?: 'timeline',
  ) => Promise<EngineResult & { readonly response: JsonObject }>;
  readonly operation: (
    db: DatabaseConnection,
    tx: LifecycleTransaction,
    run: RunRow,
    actor: EngineActor,
    now: Date,
    prepared: Prepared,
  ) => Operation;
  readonly nodeTasks: (
    db: DatabaseConnection,
    nodeRun: NodeRunRow,
  ) => Promise<TaskRow[]>;
  readonly person: (op: Operation, userId: string | undefined) => string;
  readonly request: (
    db: DatabaseConnection,
    runId: string,
    requestId: string,
    operation: string,
  ) => Promise<RequestRow | undefined>;
  readonly requireApplicant: (op: Operation) => void;
  readonly run: (db: DatabaseConnection, runId: string) => Promise<RunRow>;
  readonly saveRequest: (
    db: DatabaseConnection,
    runId: string,
    requestId: string,
    operation: string,
    response: JsonObject,
    now: Date,
  ) => Promise<void>;
  readonly setRun: (op: Operation, values: Partial<RunRow>) => Promise<void>;
  readonly settleNode: (
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
    rejectionComment?: string | null,
  ) => Promise<void>;
  readonly task: (db: DatabaseConnection, taskId: string) => Promise<TaskRow>;
  readonly tasks: (
    db: DatabaseConnection,
    filter: RepositoryFilter<TaskRow>,
  ) => Promise<TaskRow[]>;
  readonly transaction: <T>(
    work: (tx: LifecycleTransaction) => Promise<T>,
  ) => Promise<T>;
  readonly replaceTask: (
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
  ) => Promise<JsonObject | void>;
  readonly updateTask: (
    op: Operation,
    task: TaskRow,
    values: Partial<TaskRow>,
  ) => Promise<void>;
}
export type TaskExecutor = (
  kernel: ApprovalKernel,
  op: Operation,
  task: TaskRow,
  nodeRun: NodeRunRow,
  node: WorkNode,
  input: TaskActionInput,
  comment: string | null,
  precheck: boolean,
  action: TaskAction,
) => Promise<JsonObject | void>;
export type EmptyAssigneePolicy = (
  kernel: ApprovalKernel,
  op: Operation,
  node: WorkNode,
  nodeRun: NodeRunRow,
) => Promise<'wait' | { readonly next: CompiledNode | undefined }>;
export type AutoDecisionProvider = (
  kernel: ApprovalKernel,
  op: Operation,
  node: WorkNode,
  userId: string,
) => Promise<AutoDecision | undefined>;
export type { AssigneeResolver } from './assignees.js';
export interface TaskActionHandler {
  readonly fields?: import('../../shared/schemas/flow.js').DefinitionFields;
  readonly run: TaskExecutor;
  readonly requirePending?: boolean;
  readonly event?: EventAction;
  readonly authorize?: (task: TaskRow, actor: EngineActor) => void;
  readonly receipt?: (taskId: string, actorId: string) => string;
  readonly decision?: (node: WorkNode) => boolean;
  /** Whether a precheck may try the action. */
  readonly precheck?: boolean;
  /** Other names a precheck or a package test step may give the action, each with the input it implies. */
  readonly aliases?: Readonly<Record<string, Partial<TaskActionInput>>>;
  /** The input standing for the people a precheck's `target` or a package test step's `userIds` names. */
  readonly target?: (people: readonly string[]) => Partial<TaskActionInput>;
  /** Fields of the action's own input that a precheck body or a package test step passes on. */
  readonly input?: import('zod').ZodRawShape;
  /** The people the input names besides `userId`: read before the operation, and shown to hooks as `target.users`. */
  readonly people?: (
    input: Omit<TaskActionInput, 'requestId'>,
  ) => readonly string[] | undefined;
  /**
   * The hook `action`s the task action reports, each with the status it closes the task with (`null` for none). They
   * are `when.action` conditions of `beforeAct` and `afterAct` hooks, or of `afterAct` only with `afterActOnly`.
   */
  readonly hookActions?: Readonly<Record<string, TaskStatus | null>>;
  readonly afterActOnly?: boolean;
  /** Representative calls the hook check makes `beforeAct` hooks answer. */
  readonly probes?: (
    node:
      | import('../../shared/definition/types.js').ApproveNode
      | import('../../shared/definition/types.js').HandleNode,
    actor: { readonly id: string },
    other: { readonly id: string },
  ) => readonly import('../code/hook-probe.js').HookProbe[];
}
export interface ActionViews {
  readonly hookFields?: (
    parent: TaskRow | undefined,
    tasks: readonly TaskRow[],
    people: ReadonlyMap<
      string,
      import('../../shared/views.js').ApprovalUserRef
    >,
  ) => object;
  readonly task?: (
    task: TaskRow,
    node: WorkNode,
    canExit: boolean,
  ) => Pick<import('../../shared/views.js').ApprovalTaskView, 'allowed'> & {
    exclusive?: boolean;
    fields?: object;
  };
  readonly seatActions?: (
    tasks: readonly TaskRow[],
    viewerId: string,
    personalSession: boolean,
    exits: ReadonlySet<string>,
  ) => object;
  readonly documentActions?: (
    kernel: ApprovalKernel,
    db: DatabaseConnection,
    tasks: readonly TaskRow[],
    run: RunRow | undefined,
    model: FlowModel | undefined,
    viewer: import('../documents/views.js').Viewer,
    applicant: boolean,
    status: string,
  ) => Promise<object>;
}
export interface SeatOperations {
  /** An independently represented seat can coexist with another for its holder and requires their explicit decision. */
  readonly independent?: (task: TaskRow) => boolean;
  readonly vacancyRecipients?: (task: TaskRow) => readonly string[] | null;
  readonly resolveSeat?: (
    kernel: ApprovalKernel,
    op: Operation,
    node: WorkNode,
    owner: string,
    rule?: unknown,
  ) => Promise<Seat>;
  readonly recordSeat?: (
    kernel: ApprovalKernel,
    op: Operation,
    task: TaskRow,
    owner: string,
    seat: Seat,
  ) => Promise<void>;
}
