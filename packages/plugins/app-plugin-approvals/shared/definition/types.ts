import type { UserScopeCondition } from '../user-scope.js';
import type { EventOverrides } from '../notifications/templates.js';
import type {
  ApprovalApproveFields,
  ApprovalFlowSettings,
} from '../definition.js';

// The files of an approval package (package.md section 2). flow.json and env.json follow docs/approval/spec/flow.ts,
// which this file must stay in step with; their structure is checked by the schemas in ../schemas.

export interface Flow<Extra extends PluginNode = never> {
  $schema?: string;
  description?: string;
  start?: {
    name?: string;
    draft?: boolean;
    allUsers?: boolean;
    initiators?: UserScopeCondition[];
  };
  settings?: FlowSettings;
  nodes: FlowNode<Extra>[];
}

export interface FlowSettings extends ApprovalFlowSettings {
  withdraw?: 'beforeFirstAction' | 'beforeEnd' | 'never'; // D11, default beforeFirstAction
  onEmpty?: string; // D14, default determined by registered policies
  onApplicant?: 'normal' | 'autoApprove'; // D15, default normal
}

export interface PluginNode<C = unknown> extends NodeBase {
  type: string;
  config: C;
}
export type FlowNode<Extra extends PluginNode = never> =
  ApproveNode | HandleNode | BranchNode<Extra> | CcNode | Extra;

export interface NodeBase {
  key: string; // ^[a-z][a-z0-9_-]*$, unique across the whole tree
  name?: string; // locale key (node.<key>) or literal text
  description?: string;
}

export type ReturnTarget = 'applicant' | 'previous' | 'visited';

export interface ApproveNode extends NodeBase, ApprovalApproveFields {
  type: 'approve';
  notifications?: EventOverrides<
    | keyof import('../definition.js').ApprovalTaskNoticeEvents
    | `${string}.${string}`
  >;
  assignee: UserScopeCondition | UserScopeCondition[];
  mode?: string; // seq is the legacy spelling of sequential countersign.
  sequential?: boolean; // Only for all; defaults to parallel.
  actions?: import('../../shared/definition.js').ApprovalNodeActions & {
    approveNeedsComment?: boolean; // default false
    rejectNeedsComment?: boolean; // default true
    reject?: boolean; // default true
    return?: false | ReturnTarget[]; // default ['applicant']
    extensions?: Record<string, boolean>;
  };
}

export interface HandleNode extends NodeBase {
  type: 'handle';
  notifications?: EventOverrides<
    | keyof import('../definition.js').ApprovalTaskNoticeEvents
    | `${string}.${string}`
  >;
  assignee: UserScopeCondition | UserScopeCondition[];
  mode?: 'any' | 'all'; // default any
  actions?: import('../../shared/definition.js').ApprovalNodeActions & {
    doneNeedsComment?: boolean; // default false
    return?: false | ReturnTarget[]; // default ['applicant']
    extensions?: Record<string, boolean>;
  };
}

export interface BranchNode<Extra extends PluginNode = never> extends NodeBase {
  type: 'branch';
  notifications?: never;
  branches?: Branch<Extra>[]; // Omitted or empty continues after the node. Otherwise at least two, with one final else.
}

export type Branch<Extra extends PluginNode = never> = {
  key: string; // unique within its branch node
  name?: string;
  description?: string;
  nodes: FlowNode<Extra>[];
} & ({ when: string; else?: never } | { else: true; when?: never });

export interface CcNode extends NodeBase {
  type: 'cc';
  notifications?: EventOverrides<'cc' | `${string}.${string}`>;
  to: UserScopeCondition[];
}

// env.json / env.<name>.json: the specific people of one environment (env.md). A version is flow.json plus these values; not exported with the package.
export interface FlowEnv {
  scopes?: Record<string, UserScopeCondition[]>;
  $schema?: string;
  start?: NodeEnv; // Initiators and extension lists by username.
  nodes?: Record<string, NodeEnv>; // node key -> its type's x-env fields
}

// Official node types declare users. Extensions may declare independent lists.
export interface NodeEnv {
  [field: string]: string[]; // usernames; approve / handle when assignee.type is env (order = seq order), cc when to contains env
}

/** How many fields a document's card shows from `summary`. */
export const MAX_SUMMARY_FIELDS = 3;

/** approval.json: what the approval is called, where it is listed and how its documents are referenced. */
export interface ApprovalInfo {
  $schema?: string;
  name: string; // locale key or literal text
  description?: string;
  icon?: string; // a lucide icon name
  category?: string; // locale key or literal text
  refKey?: string; // optional business reference template
  title?: string; // title template with {{field}} and {{applicant.field}}
  numbering?: string; // document number template, such as CG-{{YYYYMM}}-{{0000}} (numbering.ts)
  localizedTitles?: Readonly<Record<string, string>>;
  startFormOrder?: string[]; // optional order of top-level fields in the default start and resubmit forms
  summary?: string[]; // fields on a document's card
}

/** The access a column gives a field. A cell left out is `hide`. */
export type FieldAccess = 'hide' | 'read' | 'edit' | 'req';

/** permissions.json: field -> column -> access. Columns are start, resubmit and the approve, handle and cc node keys. */
export interface FieldPermissions {
  $schema?: string;
  fields: Record<string, Record<string, FieldAccess>>;
}

/** The system columns of permissions.json that are not nodes. */
export const SYSTEM_COLUMNS: readonly ['start', 'resubmit'] = [
  'start',
  'resubmit',
];

/** Node keys that name something else: the start and resubmit columns and steps, and the end of a flow. */
export const RESERVED_NODE_KEYS: readonly ['start', 'resubmit', 'end'] = [
  'start',
  'resubmit',
  'end',
];

/** Whether applicants may save a draft before submitting (`start.draft`): allowed unless the flow sets it to false. */
export function allowsDraft(start: Flow['start']): boolean {
  return start?.draft ?? true;
}
