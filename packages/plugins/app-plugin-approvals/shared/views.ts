import type {
  ApprovalTaskFields,
  ApprovalActionFields,
  ApprovalExtraBoxes,
} from './definition.js';
/**
 * What the approval center's routes answer with (`docs/approval/spec/api.md` sections 3–5), shared by the server
 * views that build them and the pages that read them.
 */
import type { FieldAccess } from './definition/types.js';

export type DocumentState =
  | 'draft'
  | 'running'
  | 'returned'
  | 'approved'
  | 'rejected'
  | 'withdrawn'
  | 'terminated';

import type {
  FieldColumnView,
  FieldPresentationText,
  FieldReadDisplay,
  FieldRelationView,
  FieldWidget,
} from './field-display.js';

export type TaskKind = 'main' | 'addsign' | 'cc';

/** Why a `returned` document is back with its applicant: they withdrew it, or an approver or a step returned it. */
export type RevisionCause = 'withdraw' | 'return';

export type VisibleAccess = Exclude<FieldAccess, 'hide'>;

export interface ApprovalUserRef {
  readonly id: string;
  readonly nickname: string;
}

export interface ApprovalAttachmentRef {
  readonly fileId: string;
  readonly filename: string;
  readonly mimeType: string;
  readonly size: number;
}

export interface ApprovalFieldView
  extends FieldPresentationText, FieldReadDisplay {
  readonly name: string;
  readonly title: string;
  /** The field's input type derived from the model, such as `string` or `number`. */
  readonly interface: string;
  readonly permission: VisibleAccess;
  /** The model’s display widget, explicit or inferred. */
  readonly widget?: FieldWidget;
  readonly defaultValue?: unknown;
  readonly columns?: readonly FieldColumnView[] | undefined;
  readonly relation?: FieldRelationView;
  readonly decimals?: number;
  readonly currency?: string;
  /** A line under the field. */
  readonly help?: string;
  /** An enum's values and the texts of those that have one. */
  readonly options?: {
    readonly values?: readonly string[];
    readonly labels?: Readonly<Record<string, string>>;
  };
}

/** What a list needs to show a summary field's value as the document page does (`formatShownValue`). */
export type ApprovalSummaryFieldDisplay = Pick<
  ApprovalFieldView,
  | 'interface'
  | 'widget'
  | 'decimals'
  | 'currency'
  | 'grouping'
  | 'unit'
  | 'trueLabel'
  | 'falseLabel'
>;

export interface ApprovalFlowCard {
  readonly key: string;
  readonly name: string;
  readonly icon: string;
  readonly category: string;
  readonly description?: string;
}

export interface ApprovalPageAssets {
  readonly js: string;
  readonly css: string;
  /** This version's UI translations in the requested language. */
  readonly texts?: Readonly<Record<string, string>>;
}

export interface ApprovalStartForm {
  readonly viewerId: string;
  readonly createdDocumentId?: string | undefined;
  readonly key: string;
  readonly versionId: string;
  readonly revision: number;
  readonly versionNo: number;
  readonly name: string;
  readonly icon: string;
  readonly category: string;
  readonly description?: string | undefined;
  readonly fields: readonly ApprovalFieldView[];
  readonly draftAllowed: boolean;
  readonly ui: ApprovalPageAssets | null;
  readonly uiUnavailable?: boolean;
}

export interface ApprovalPathStepView extends Pick<
  import('./hooks.js').NodeContext<object>['node'],
  'policy' | 'verdict'
> {
  /** The key of the container step it belongs to, which precedes it in the path. */
  readonly containerKey?: string;
  /** For a container: how many of its child steps are left out because their conditions are not met. */
  readonly skippedChildren?: number;
  readonly nodeKey: string;
  readonly name: string;
  readonly type: string;
  readonly description?: string;
  readonly assignees: readonly ApprovalUserRef[];
  readonly deferred?: boolean;
  readonly empty?: string;
  /** `applicant`, or the key of an extension's automatic decision. */
  readonly auto?: string;
}

export type TaskActionName =
  'approve' | 'reject' | 'complete' | 'return' | (string & {});

export type DocumentActionName =
  | 'submit'
  | 'resubmit'
  | 'withdraw'
  | 'cancel'
  | (string & {})
  | 'comment'
  | 'executeAction'
  | 'terminate';

export type TaskOperation = TaskActionName | (string & {});

export interface ApprovalCopy {
  readonly taskId: string;
  readonly runSeq: number;
  readonly nodeName: string;
  readonly createdAt: string;
  readonly status: 'read' | 'unread';
}

export interface ApprovalTaskView extends ApprovalTaskFields {
  readonly id: string;
  readonly kind: TaskKind;
  readonly status: string;
  /** `applicant`, `empty`, or the key of an extension's automatic decision. */
  readonly auto?: string;
  readonly nodeKey: string;
  readonly nodeName: string;
  readonly assignee: ApprovalUserRef | null;
  readonly comment: string | null;
  readonly actedAt: string | null;
  readonly createdAt: string;
  readonly workStartedAt: string | null;
  readonly parentTaskId?: string;
  readonly fromTaskId?: string;
  readonly allowed?: readonly TaskActionName[];
  readonly returnTargets?: readonly {
    readonly target: string;
    readonly name: string;
  }[];
  readonly needsComment?: Partial<
    Record<'approve' | 'reject' | 'complete' | 'return', boolean>
  >;
}

export interface ApprovalNodeView extends Pick<
  import('./hooks.js').NodeContext<object>['node'],
  'policy' | 'verdict'
> {
  readonly key: string;
  readonly name: string;
  readonly type: string;
  /** The visit's id; a step still to come has none. */
  readonly id?: string;
  /** The `id` of the container visit that entered this step. */
  readonly containerId?: string;
  /** For a step still to come inside a container: the container's `key`. */
  readonly containerKey?: string;
  readonly pluginView?: unknown;
  readonly unavailable?: boolean;
  readonly description?: string;
  /** `stopped`: the step was in progress when the run ended, by a return, a withdrawal or a termination. */
  readonly status: 'done' | 'active' | 'todo' | 'skipped' | 'stopped';
  /** How a container that is `done` ended, when it did not succeed or was skipped. */
  readonly ended?: 'rejected' | 'returned' | 'cancelled' | 'skipped';
  readonly tasks: readonly ApprovalTaskView[];
  readonly deferred?: boolean;
  /** For a node still to come: the people it would go to now. */
  readonly assignees?: readonly ApprovalUserRef[];
}

export interface ApprovalRunView {
  readonly id: string;
  readonly seq: number;
  readonly revision: number;
  readonly status: string;
  readonly currentNodeKey: string | null;
  readonly startedAt: string;
  readonly endedAt: string | null;
  readonly nodes: readonly ApprovalNodeView[];
}

export interface ApprovalDocumentActions extends ApprovalActionFields {
  readonly terminate: boolean;
  readonly extensions?: readonly import('./actions.js').AvailableAction[];
  readonly submit: boolean;
  readonly resubmit: boolean;
  readonly edit: boolean;
  readonly delete: boolean;
  readonly cancel: boolean;
  readonly comment: boolean;
  readonly withdraw: { readonly allowed: boolean; readonly reason?: string };
  /** An administrator on a running document, for the administrator actions of installed extensions (ui.md 4.4). */
  readonly manage: boolean;
}

export interface ApprovalDocument {
  readonly reviewRequired?: boolean | undefined;
  /** A draft an extension started for its applicant, who submits or discards it. */
  readonly pluginDraft?: boolean;
  /** The document's id: its page and every operation on it use it. */
  readonly id: string;
  readonly writeBackResults?: readonly import('./hooks.js').WriteBackResult[];
  readonly refKey: string | null;
  /** The number its approval gave it (`numbering`); null while it has none, when pages show the id. */
  readonly documentNo?: string | null;
  readonly approvalKey: string;
  readonly name: string;
  readonly icon: string;
  readonly status: DocumentState;
  /** While `returned`: whether the applicant withdrew it or it was returned to them. */
  readonly revisionCause?: RevisionCause;
  readonly title: string;
  readonly summary: Readonly<Record<string, unknown>>;
  readonly initiator: ApprovalUserRef | null;
  readonly version: { readonly id: string; readonly no: number } | null;
  readonly run: ApprovalRunView | null;
  readonly values: Readonly<Record<string, unknown>>;
  readonly draftLoss?: {
    readonly labels: readonly string[];
    readonly fields: readonly string[];
    readonly concealed: boolean;
  };
  readonly initialValues: Readonly<Record<string, unknown>> | null;
  readonly fields: readonly ApprovalFieldView[];
  readonly myTasks: readonly ApprovalTaskView[];
  /** All rounds, absent on servers without manual read status. */
  readonly myCopies?: readonly ApprovalCopy[];
  readonly actions: ApprovalDocumentActions;
  readonly ui: ApprovalPageAssets | null;
  readonly uiUnavailable?: boolean;
}

export interface ApprovalDocumentSummary {
  /** `summary` holds the fields the list's identity may see; `summaryTitles` their titles. */
  readonly id: string;
  readonly refKey: string | null;
  /** The number its approval gave it (`numbering`); null while it has none, when pages show the id. */
  readonly documentNo?: string | null;
  readonly approvalKey: string;
  readonly name: string;
  readonly icon: string;
  readonly title: string;
  readonly summary: Readonly<Record<string, unknown>>;
  readonly summaryTitles: Readonly<Record<string, string>>;
  /** How each summary field reads, as on the document page: grouped numbers, money with its currency, local times. */
  readonly summaryDisplay?: Readonly<
    Record<string, ApprovalSummaryFieldDisplay>
  >;
  readonly status: string;
  /** A draft an extension started for its applicant to submit. */
  readonly pluginDraft?: boolean | undefined;
  /** While `returned`: whether the applicant withdrew it or it was returned to them. */
  readonly revisionCause?: RevisionCause;
  readonly initiator: ApprovalUserRef | null;
  readonly versionNo: number | null;
  readonly currentNodeKey: string | null;
  readonly currentNodeName: string | null;
  readonly startedAt: string | null;
  readonly endedAt: string | null;
  /** The whole list only (documents management, ui.md 5.15): who holds the open tasks, and the last change. */
  readonly assignees?: readonly ApprovalUserRef[];
  readonly lastActionAt?: string | null;
  /** In flight: since when the document waits where it is (the current node, or the return). */
  readonly waitingSince?: string | null;
  /** In flight: a current node's task has nobody to handle it (`unassigned`). */
  readonly unassigned?: boolean;
}

export type ApprovalProgress = Pick<
  ApprovalDocumentSummary,
  | 'id'
  | 'approvalKey'
  | 'name'
  | 'title'
  | 'status'
  | 'initiator'
  | 'currentNodeKey'
  | 'currentNodeName'
  | 'startedAt'
  | 'endedAt'
>;

export interface ApprovalTaskListItem {
  /** Immediate recipient of a transferred task. The original task keeps its historical signer. */
  readonly transferredTo?: ApprovalUserRef;
  readonly copy?: ApprovalCopy;
  /** What the viewer may decide from the list, without opening the document; absent where the document is needed. */
  readonly batch?: {
    /** Sent back with the decision, which is refused when the document has changed since the list was read. */
    readonly revision: number;
    readonly actions: readonly ('approve' | 'reject' | 'return')[];
    readonly approveNeedsComment?: boolean;
  };
  readonly task: ApprovalTaskView;
  /** The key of the container step the task's step belongs to. The person can have a task at each of its steps. */
  readonly containerKey?: string;
  readonly document: ApprovalDocumentSummary;
  readonly ui: { readonly js: string; readonly css: string } | null;
}

interface ApprovalTraceText {
  readonly text: string;
  readonly i18nKey?: string;
  readonly i18nNs?: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** How one condition of a step found its people, as the `traces` of a `resolve` event's data. */
export interface ApprovalAssigneeTrace {
  readonly condition: number;
  readonly steps: readonly {
    readonly label: ApprovalTraceText;
    readonly note?: ApprovalTraceText;
    readonly users?: readonly { readonly id: string; readonly name: string }[];
  }[];
  readonly users: readonly { readonly id: string; readonly name: string }[];
  readonly total: number;
}

export interface ApprovalEventView {
  readonly id: string;
  readonly runId: string;
  readonly runSeq: number;
  readonly nodeKey: string | null;
  readonly nodeName: string | null;
  readonly taskId: string | null;
  readonly actor: ApprovalUserRef | null;
  readonly onBehalfOf: ApprovalUserRef | null;
  readonly originalAssignee: ApprovalUserRef | null;
  readonly signer: ApprovalUserRef | null;
  readonly viaAgent: boolean;
  readonly action: string;
  readonly data: Readonly<Record<string, unknown>>;
  /** What the viewer may see of the visit of a plugin's step the event belongs to (`data.nodeRunId`). */
  readonly pluginView?: unknown;
  readonly at: string;
}

export type TaskBox = Extract<
  'pending' | 'done' | 'cc' | keyof ApprovalExtraBoxes,
  string
>;

/** One approval under a todo center source: its name and its active items; what is finished is never counted. */
export interface ApprovalTaskGroup {
  readonly approvalKey: string;
  readonly name: string;
  readonly icon: string;
  /** Pending tasks, the viewer's own running and returned documents, unread copies or unassigned tasks; 0 under `done`. */
  readonly count: number;
  /** Those of `count` that need the viewer first: returned documents and drafts a plugin sent, or an extension's own kind. */
  readonly alert?: number;
  /** Under `mine` only: the viewer's own drafts; those a plugin sent them are in `alert`. */
  readonly drafts?: number;
  /** Under `mine` only: those of `alert` that are drafts a plugin sent the viewer to submit; the rest were returned. */
  readonly toSubmit?: number;
}

/** The todo center's navigation: the approvals each source holds. `unassigned` for administrators only. */
export interface ApprovalTaskGroups {
  readonly pending: readonly ApprovalTaskGroup[];
  readonly done: readonly ApprovalTaskGroup[];
  readonly cc: readonly ApprovalTaskGroup[];
  readonly mine: readonly ApprovalTaskGroup[];
  readonly unassigned?: readonly ApprovalTaskGroup[];
}

export interface TaskListQuery {
  readonly box: string;
  readonly approvalKey?: string;
  readonly q?: string;
  readonly read?: boolean;
  /** `box=done` only: the tasks decided one way. */
  readonly result?: TaskResult;
  /** An extension's box only: the tab it declared. */
  readonly status?: string;
  readonly pageSize: number;
  readonly pageToken?: string;
  /** Pages the center's own boxes by number instead of `pageToken`, with the total. */
  readonly page?: number;
}

export const TASK_RESULTS = ['approved', 'rejected', 'returned'] as const;
export type TaskResult = (typeof TASK_RESULTS)[number];

export interface TaskPage {
  readonly data: ApprovalTaskListItem[];
  readonly meta: {
    readonly nextPageToken?: string;
    readonly total?: number;
    readonly page?: number;
    readonly pageSize?: number;
  };
}

export interface DocumentListQuery {
  readonly mine: boolean;
  readonly refKey?: string;
  readonly status?: readonly string[];
  readonly approvalKey?: string;
  readonly versionNo?: number;
  readonly q?: string;
  readonly sort?: DocumentSort;
  readonly page: number;
  readonly pageSize: number;
}

/**
 * The documents management list's orders (ui.md 5.15): `submitted` newest first (the default), `waiting` the longest
 * waiting in flight first, `ended` the latest finished first.
 */
export const DOCUMENT_SORTS = ['submitted', 'waiting', 'ended'] as const;
export type DocumentSort = (typeof DOCUMENT_SORTS)[number];

/** The whole list's documents by tab (ui.md 5.15), under the same approval, version and search. */
export interface DocumentCounts {
  /** In flight: `running` and `returned`. */
  readonly running: number;
  /** Waiting for the applicant's changes, withdrawn by them or returned to them. */
  readonly returned: number;
  /** `approved`, `rejected`, `withdrawn` and `terminated`. */
  readonly finished: number;
  readonly all: number;
}

export interface CursorPage<T> {
  readonly data: T[];
  readonly meta: { readonly nextPageToken?: string };
}

export interface NumberedPage<T> {
  readonly data: T[];
  readonly meta: {
    readonly total: number;
    readonly page: number;
    readonly pageSize: number;
  };
}

/** A page of documents; the whole list also counts them by tab. */
export interface DocumentPage extends NumberedPage<ApprovalDocumentSummary> {
  readonly meta: NumberedPage<ApprovalDocumentSummary>['meta'] & {
    readonly counts?: DocumentCounts;
  };
}
