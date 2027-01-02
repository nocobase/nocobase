import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';
import type { Flow, PluginNode } from '../shared/definition/types.js';
import type { ApprovalProblem } from '../shared/definition/problems.js';
import {
  nodeType,
  type PluginHookPhase,
} from '../shared/definition/node-types.js';
import type { JsonSchema } from '../shared/schemas/types.js';
import type { ApprovalCheckContext } from './definitions/check.js';
import type { NodeRunRow } from './engine/rows.js';
import type { Viewer } from './documents/views/shared.js';
import type { ValueType } from '../shared/expressions.js';

/** Result name to its type, as conditions read it. */
export type ResultFieldTypes = Readonly<Record<string, ValueType | 'relation'>>;

export type NodeResult =
  | { kind: 'wait' }
  | {
      kind: 'complete';
      outcome: string;
      comment?: string;
      values?: JsonObject;
      /** The names in `values` that hold a number as text, such as a decimal. Conditions read them as numbers. */
      numbers?: string[];
      save?: JsonObject;
      cause?: JsonObject;
    }
  | {
      kind: 'reject' | 'return' | 'cancel';
      comment?: string;
      /** The user whose decision ended the step, as the notice's `actor`. Without it the notice names nobody. */
      actorId?: string;
      /**
       * Why the step ended this way, as facts `view` and `describe` word for each reader. It stays in the node's `ext`,
       * so nobody reads it without them. A `comment` beside it reaches hooks only.
       */
      cause?: JsonObject;
    };
export type PluginPreviewResults = ReadonlyMap<
  string,
  Exclude<NodeResult, { kind: 'wait' }>
>;
/** Who reads a text about a step, and in which language. */
export interface NodeReader {
  readonly userId: string;
  readonly locale: string;
}
export interface ApprovalNodeContext<T> {
  db: DatabaseConnection;
  afterCommit(callback: () => void | Promise<void>): void;
  nodeRun: NodeRunRow;
  documentId: string;
  initiatorId: string;
  values: Readonly<JsonObject>;
  compiled: T;
  container?: {
    /** Evaluate against this visit. Unresolved conditions are included and recorded. */
    matched(): Promise<readonly string[]>;
    /** Snapshot ext and enter each work step. Inspect children() for immediate outcomes. */
    enterChildren(keys: readonly string[], ext?: JsonObject): Promise<void>;
    children(): Promise<readonly NodeRunRow[]>;
  };
}
export interface ApprovalNodeType<C = unknown, T = unknown> {
  type: string;
  schema: JsonSchema;
  outcomes: readonly string[];
  /**
   * The node hooks an approval may write for the step. `afterEnter` runs before `enter`, and so before the hooks of the
   * steps a container holds. `afterLeave` runs once the step and what it holds are closed, with one of `outcomes`, or
   * `rejected`, `returned` or `cancelled`. Hooks of a phase left out fail the check.
   */
  hooks?: readonly PluginHookPhase[];
  container?: {
    /** Called for work settled after entry. A non-wait result cancels unfinished children. */
    onChildSettle(
      context: ApprovalNodeContext<T>,
      child: NodeRunRow,
    ): Promise<NodeResult>;
    returnable?(run: NodeRunRow): boolean;
  };
  /** Opt in only for results safe for every document viewer. */
  publishResults?: boolean;
  resultFields?(config: C): Readonly<Record<string, ValueType>>;
  /**
   * The types of the same results when telling them takes reading something else, such as another approval's form. The
   * check before a version is used prefers them to `resultFields`, which answers whoever cannot wait. A `relation` is a
   * person, a file or a record, which a condition cannot compare.
   */
  resolveResultFields?(this: void, config: C): Promise<ResultFieldTypes>;
  hasProcessed?(
    this: void,
    db: DatabaseConnection,
    run: NodeRunRow,
  ): Promise<boolean>;
  /**
   * The step takes people by name from `env.json` `nodes.<key>.users`, as an approve node does, whenever the node
   * matches `requiredWhen` (paths from the node, such as `config.team[].type`). `compile` receives their ids.
   */
  readonly envUsers?: {
    readonly requiredWhen: Readonly<Record<string, unknown>>;
  };
  compile(config: C, context: { key: string; users: readonly string[] }): T;
  check?(
    config: C,
    context: ApprovalCheckContext & {
      path: string;
      approvalKey: string;
      nodeKey: string;
      flow: Flow<PluginNode>;
      documentModel:
        import('../shared/definition/model.js').ApprovalModel | undefined;
    },
  ): Promise<readonly ApprovalProblem[]>;
  enter(context: ApprovalNodeContext<T>): Promise<NodeResult>;
  leave?(
    context: ApprovalNodeContext<T>,
    reason: 'completed' | 'cancelled',
  ): Promise<void>;
  preview?(
    compiled: T,
    context: {
      initiatorId: string;
      record: Readonly<Record<string, unknown>>;
      /** Container children in entry order, including an empty list when none match. Omitted for other steps. */
      matchedKeys?: readonly string[];
    },
  ): Promise<{ outcome?: string; values?: JsonObject; description?: string }>;
  /** What the viewer may see of one visit of the step: `pluginView` of the node and of the events of that visit. */
  view?(run: NodeRunRow, viewer: Viewer): Promise<unknown>;
  /**
   * The words for a result's `cause` in the notice of the document's end, for one reader. Leave out what they may not
   * see.
   */
  describe?(run: NodeRunRow, reader: NodeReader): Promise<string | undefined>;
}
export class ApprovalNodeTypes extends Map<string, ApprovalNodeType> {
  override set(key: string, value: ApprovalNodeType): this {
    if (
      key !== value.type ||
      !/^[a-z][a-zA-Z0-9_-]{0,63}$/.test(key) ||
      nodeType(key) ||
      key === 'start' ||
      this.has(key)
    )
      throw new Error('Invalid or duplicate approval node type: ' + key);
    return super.set(key, value);
  }
}
export interface PluginStart {
  source: string;
  skipDraft?: boolean;
  trustedValues?: boolean;
  skipEnabled?: boolean;
  skipInitiator?: boolean;
}
