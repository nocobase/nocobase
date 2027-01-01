import type {
  ApprovalScopes,
  EnvFields,
  UserScopeCondition,
} from '../../shared/user-scope.js';
import type {
  ExpressionNode,
  ExpressionSyntaxError,
} from '../../shared/expressions.js';
import type { ApprovalModel } from '../../shared/definition/model.js';
import type {
  ApprovalApproveFields,
  ApprovalFlowSettings,
} from '../../shared/definition.js';
/**
 * The flow model a version runs on (`docs/approval/spec/architecture.md` section 3, `compiler`): the version's files
 * with every default filled in, the nodes indexed by key, the field permission matrix and the wording. A model is
 * immutable and depends only on the version's content and environment values, so it is cached by their hashes.
 */
import type {
  ApproveNode,
  HandleNode,
  CcNode,
  ApprovalInfo,
  FieldAccess,
  ReturnTarget,
} from '../../shared/definition/types.js';

/** Environment values as stored on a version: user ids, not usernames (env.md section 5). */
export interface StoredEnv {
  /** Only on older versions, which keep it as stored; read it through `modernEnv`. */
  readonly scopes?: ApprovalScopes;
  readonly start?: EnvFields;
  readonly nodes?: Readonly<Record<string, EnvFields>>;
}

/** Extension settings are kept as written; the extension applies its own defaults. */
export interface CompiledSettings extends ApprovalFlowSettings {
  readonly withdraw: 'beforeFirstAction' | 'beforeEnd' | 'never';
  readonly onEmpty?: string;
  readonly onApplicant: 'normal' | 'autoApprove';
}

interface CompiledNodeBase {
  readonly key: string;
  readonly name: string;
  readonly description?: string;
}

export interface CompiledApproveNode
  extends CompiledNodeBase, ApprovalApproveFields {
  readonly notifications?: NonNullable<ApproveNode['notifications']>;
  readonly type: 'approve';
  readonly assignee: UserScopeCondition | UserScopeCondition[];
  readonly mode: string;
  readonly sequential?: boolean;
  readonly actions: import('../../shared/definition.js').ApprovalNodeActions & {
    readonly approveNeedsComment: boolean;
    readonly rejectNeedsComment: boolean;
    readonly reject: boolean;
    readonly return: readonly ReturnTarget[];
    readonly extensions?: Readonly<Record<string, boolean>>;
  };
  /** A single default assignee stays tolerant of missing roles when the environment replaces it. */
  readonly lenient?: true;
  /** The people of an `env` placeholder, in order. */
  readonly users: readonly string[];
}

export interface CompiledHandleNode extends CompiledNodeBase {
  readonly notifications?: NonNullable<HandleNode['notifications']>;
  readonly type: 'handle';
  readonly assignee: UserScopeCondition | UserScopeCondition[];
  readonly mode: 'any' | 'all';
  readonly actions: import('../../shared/definition.js').ApprovalNodeActions & {
    readonly doneNeedsComment: boolean;
    readonly return: readonly ReturnTarget[];
    readonly extensions?: Readonly<Record<string, boolean>>;
  };
  readonly lenient?: true;
  readonly users: readonly string[];
}

export interface CompiledBranch {
  readonly key: string;
  readonly name: string;
  readonly when?: ExpressionNode | ExpressionSyntaxError;
  readonly else: boolean;
  readonly nodes: readonly CompiledNode[];
}

export interface CompiledBranchNode extends CompiledNodeBase {
  readonly notifications?: never;
  readonly type: 'branch';
  readonly branches: readonly CompiledBranch[];
  readonly stepKeys: readonly string[];
}

export interface CompiledCcNode extends CompiledNodeBase {
  readonly notifications?: NonNullable<CcNode['notifications']>;
  readonly type: 'cc';
  readonly to: readonly UserScopeCondition[];
  readonly users: readonly string[];
}

export interface CompiledPluginNode extends CompiledNodeBase {
  readonly type: 'plugin';
  readonly notifications?: never;
  readonly pluginType: string;
  readonly compiled: unknown;
  readonly container?: Pick<CompiledBranchNode, 'branches' | 'stepKeys'>;
}
export type CompiledNode =
  | CompiledPluginNode
  | CompiledApproveNode
  | CompiledHandleNode
  | CompiledBranchNode
  | CompiledCcNode;

/** Where a node sits: the list it is in, its index there, and the branch that list belongs to. */
export interface NodePlace {
  readonly container?: true;
  readonly node: CompiledNode;
  /** The key of the branch node and branch holding the list; absent at the top level. */
  readonly parent?: { readonly node: string; readonly branch: string };
  readonly index: number;
  /** The list the node is in. */
  readonly siblings: readonly CompiledNode[];
}

export interface FlowModel {
  readonly notifications?: import('../../shared/notifications/templates.js').NoticeConfig;
  readonly versionId: string;
  readonly frozen?: boolean;
  readonly revision: number;
  readonly versionNo: number;
  readonly key: string;
  readonly hash: string;
  readonly envHash: string;
  /** The version's environment values, without the retired `scopes`. */
  readonly env: StoredEnv;
  readonly approval: ApprovalInfo;
  readonly sharedFields: ReadonlySet<string>;
  readonly unsafeReferences: ReadonlyMap<string, string>;
  readonly documentModel: ApprovalModel;
  readonly start: {
    readonly draft: boolean;
    readonly allUsers?: boolean;
    readonly initiators: readonly UserScopeCondition[];
    readonly users: readonly string[];
  };
  readonly settings: CompiledSettings;
  readonly nodes: readonly CompiledNode[];
  /** Every node by key, branches included. */
  readonly places: ReadonlyMap<string, NodePlace>;
  /** The access of `field` in `column` (start, resubmit or a node key); a cell left out is `hide`. */
  access(column: string, field: string): FieldAccess;
  /** The fields `column` shows, with their access, leaving out the hidden ones. */
  columnFields(column: string): ReadonlyMap<string, FieldAccess>;
  /** Messages by locale, then key. */
  readonly locales: ReadonlyMap<string, Readonly<Record<string, string>>>;
  /** The version's files as stored, by path. */
  readonly files: ReadonlyMap<string, string>;
}
