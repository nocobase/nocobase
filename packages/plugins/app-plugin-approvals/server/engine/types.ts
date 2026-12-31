import type { Verdict } from './policies.js';
import type { ExtensionInput } from '../../shared/actions.js';
import type { ApprovalActions } from './actions.js';
import type {
  ApprovalExtensionRegistry,
  TaskActionInputFields,
} from '../spi.js';
import type { NoticePerson } from '../notifications/people.js';
import type {
  NoticeExtension,
  defaultNoticeRule,
  NoticeEvent,
} from '../../shared/notifications/templates.js';

import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';
import type { JsonObject, LifecycleTransaction } from '@nocobase/lifecycle';

import type { DocumentRow, DocumentState } from '../documents/lifecycle.js';
import type { ActContext } from '../../shared/hooks.js';
import type {
  ApprovalHookRuntime,
  HookViolation,
} from '../code/hook-runtime.js';
import type { AttachmentRow } from '../documents/attachments.js';
import type {
  CompiledApproveNode,
  CompiledCcNode,
  CompiledHandleNode,
  CompiledPluginNode,
  FlowModel,
} from '../compiler/index.js';

import type { ApprovalPeopleDirectory } from './people.js';
import type {
  AutoReason,
  NodeRunRow,
  RunRow,
  RunStatus,
  TaskRow,
} from './rows.js';

export type Id = string | number;
export type WorkNode = CompiledApproveNode | CompiledHandleNode;
/** A step whose hooks run: a plugin step's only for the phases its type declares. */
export type HookedNode = WorkNode | CompiledCcNode | CompiledPluginNode;
export type HookAction = ActContext<object>['action'] | (string & {});
export type AutoDecision = {
  reason: AutoReason;
  comment: string | null;
  from?: string;
};
export type Seat = Pick<TaskRow, 'assigneeId' | 'seat'> & {
  readonly attemptedUserId?: string;
  readonly rule?: unknown;
  readonly reason?: string;
};

/** Who acts. `admin` is set by a route that checked `approvalFlows.documents/manage` or an extension's administrator action. */
export interface EngineActor {
  readonly canView?: boolean;
  readonly canManage?: boolean;
  readonly authorization?:
    | import('@nocobase/app-plugin-authorization').AuthorizationContext
    | undefined;
  readonly id: string;
  readonly viaAgent?: boolean;
  readonly admin?: boolean;
  /** The actor's language, for messages. */
  readonly locale?: string;
  readonly timeZone?: string | undefined;
}

/** Document values submitted under the current operation's field permissions. */
export type RecordValues = Readonly<Record<string, unknown>>;

export interface EngineResult {
  readonly documentId: string;
  readonly runId: string | null;
  readonly taskId?: string;
  readonly status: DocumentState;
  /** Whether the same `requestId` had done this already. */
  readonly replayed: boolean;
  readonly reviewRequired?: boolean;
}

export interface EngineOptions {
  readonly simulateNodes?: boolean;
  readonly roleScopes?: import('@nocobase/app-plugin-users/server/tokens').UserRoleScopeRegistry;
  readonly extensions?: ApprovalExtensionRegistry | undefined;
  readonly actions?: ApprovalActions | undefined;
  readonly database: DatabaseManager;
  readonly runtime: {
    transaction<R>(work: (tx: LifecycleTransaction) => Promise<R>): Promise<R>;
  };
  readonly definitions: {
    announce?: import('../definitions/service.js').ApprovalDefinitionsService['announce'];
    models?: import('../definitions/service.js').ApprovalDefinitionsService['models'];
    model(versionId: Id, connection?: DatabaseConnection): Promise<FlowModel>;
    versionFor(key: string, initiator?: string): Promise<FlowModel | undefined>;
  };
  readonly people: ApprovalPeopleDirectory;
  readonly clock?: () => Date;
  readonly hookRuntime?: ApprovalHookRuntime;
  /** The application's language, for what the engine writes once for every reader, such as a document's title. */
  readonly defaultLocale?: string;
  /** The time zone the dates in document numbers are worked out in; the server's when absent. */
  readonly timeZone?: string;
  readonly deleteAttachment?: (file: AttachmentRow) => Promise<void>;
  /** Where notices go after each commit (section 9); none are sent without one. */
  readonly notifier?: () => ApprovalNotifier | undefined;
  readonly logger?: {
    error(message: string, details: Record<string, unknown>): void;
  };
}

/**
 * What the engine tells people (section 9): `todo` a new open task to its assignee, `cc` a copy, `unassigned` a task
 * nobody was found for (to the administrators, whom the notifier finds), `approved` / `rejected` / `returned` the
 * conclusion to the applicant.
 */
export type ApprovalNoticeType = NoticeEvent;

export interface ApprovalNotice {
  readonly direct?: boolean;
  readonly extension?: NoticeExtension;
  readonly bodySuffix?: (locale: string) => string;
  /** The words of `action.comment` for one recipient, when a plugin's step ended the document for a `cause`. */
  readonly describe?: (
    reader: import('../node-types.js').NodeReader,
  ) => Promise<string | undefined>;
  readonly rule?: ReturnType<typeof defaultNoticeRule>;
  readonly variables?: Readonly<Record<string, string>>;
  readonly applicant?: NoticePerson | undefined;
  readonly actor?: NoticePerson | undefined;
  readonly type: NoticeEvent;
  readonly channelTypes: readonly string[];
  readonly key: string;
  readonly userIds: readonly string[];
  readonly model: FlowModel;
  readonly document: Pick<
    DocumentRow,
    'id' | 'refKey' | 'documentNo' | 'title' | 'localizedTitles' | 'data'
  >;
  readonly status: RunStatus;
  readonly action: {
    type: string;
    comment: string | null;
    actorId: string | null;
  };
  readonly nodeKey: string | null;
  readonly taskId: string | null;
}

export interface ApprovalNotifier {
  readonly channelTypes: readonly string[];
  send(notices: readonly ApprovalNotice[]): Promise<void>;
}

export type TaskAction = BaseTaskAction | (string & {});
type BaseTaskAction = 'approve' | 'reject' | 'complete' | 'return' | 'markRead';

/** The input of a task action; an extension's actions add their own fields to `TaskActionInputFields`. */
export interface TaskActionInput extends TaskActionInputFields {
  readonly requestId: string;
  /** Only for markRead. Older callers omit it to mark a copy read. */
  readonly read?: boolean;
  /** Required for decisions (D22). */
  readonly revision?: number;
  readonly comment?: string | null;
  /** `return`: `applicant` or a node key. */
  readonly target?: string;
  /** The person a task goes to, such as by `transfer`. */
  readonly userId?: string;
  /** Dirty top-level fields on a decision. */
  readonly values?: RecordValues;
}

export type ApprovalPrecheckInput =
  | (ExtensionInput & { readonly event: 'extension' })
  | { readonly event: 'start'; readonly values?: RecordValues }
  | (Omit<TaskActionInput, 'requestId'> & {
      readonly event: 'act';
      readonly action: Exclude<BaseTaskAction, 'markRead'> | (string & {});
      readonly taskId?: string;
    });

export interface ApprovalPrecheckResult {
  readonly ok: boolean;
  readonly fieldViolations: readonly HookViolation[];
  readonly set: JsonObject;
}

export type Conclusion = 'cancel' | 'approve' | 'reject' | 'return';

/**
 * The people an operation may involve: role members, who is active. They are read before
 * the operation's transaction opens, from stores outside it (the authorization plugin, the users collection); reading
 * them inside would wait on a second connection, which a one-connection SQLite pool never gives.
 */
/** The steps by which one condition of a node found its people, as the `resolve` event keeps them. */
export interface AssigneeTrace {
  readonly condition: number;
  readonly steps: readonly import('@nocobase/app-plugin-users/server/tokens').UserScopeTraceStep[];
  readonly userIds: readonly string[];
}
export interface PlanItem {
  condition: import('../../shared/user-scope.js').UserScopeCondition;
  needs?: import('@nocobase/app-plugin-users/server/tokens').UserScopeNeeds;
  ids?: readonly string[];
}
export interface PeopleSnapshot {
  readonly plans?: ReadonlyMap<string, PlanItem[]>;
  readonly scopes: ReadonlyMap<string, readonly string[]>;
  readonly active: ReadonlySet<string>;
}

/** What an operation runs on, prepared before its transaction. */
export interface Prepared {
  readonly model: FlowModel;
  readonly people: PeopleSnapshot;
  readonly actor?: EngineActor;
  readonly changes?: JsonObject;
}

/** One operation on one run, inside its transaction. */
export interface Operation {
  readonly db: DatabaseConnection;
  readonly tx: LifecycleTransaction;
  run: RunRow;
  /** The document of the run, read on first use. */
  document?: DocumentRow;
  readonly model: FlowModel;
  readonly now: Date;
  readonly actor: EngineActor;
  /** Who the operation may involve, read before its transaction opened. */
  readonly people: PeopleSnapshot;
  changes?: JsonObject | undefined;
  conclusion?: Conclusion;
  conclusionComment?: string | null;
  describeConclusion?: ApprovalNotice['describe'] | undefined;
  /** The step whose result concluded the run: its `afterLeave` hook runs once the document has its new state. */
  leaving?: {
    node: HookedNode;
    run: NodeRunRow;
    outcome: string;
    target?: string;
  };
  /** Where the run stops when the operation ends without a conclusion. */
  position?: string;
  /** Sent after the commit; dropped with a rollback. */
  readonly notices: ApprovalNotice[];
  /** A vacancy may close again during the same transaction. Only notify for seats still vacant at commit. */
  readonly vacancyNotices: Map<string, () => Promise<void>>;
  readonly noticePeople: Map<string, NoticePerson | undefined>;
  notify?: ApprovalNotifier;
  action?: ApprovalNotice['action'];
  /** The task action the operation performs, whose handler names the people its hooks see as `target.users`. */
  taskAction?: TaskAction;
}

/** One step of the path a document is expected to take (api.md section 3, `ApprovalPathStep`). */
export interface PathStep {
  readonly containerKey?: string;
  readonly skippedChildren?: number;
  readonly deferred?: boolean;
  readonly verdict?: Verdict;
  readonly policy?: {
    readonly name: string;
    readonly settings: Readonly<Record<string, unknown>>;
  };
  readonly nodeKey: string;
  readonly name: string;
  readonly type: string;
  readonly description?: string;
  /** User ids, in the order tasks would be created. */
  readonly assignees: readonly string[];
  /** What happens when nobody is found. */
  readonly empty?: string;
  readonly auto?: 'applicant';
}
