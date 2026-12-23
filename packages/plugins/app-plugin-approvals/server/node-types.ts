import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';
import type { Flow, PluginNode } from '../shared/definition/types.js';
import type { ApprovalProblem } from '../shared/definition/problems.js';
import { nodeType } from '../shared/definition/node-types.js';
import type { JsonSchema } from '../shared/schemas/types.js';
import type { ApprovalCheckContext } from './definitions/check.js';
import type { NodeRunRow } from './engine/rows.js';
import type { Viewer } from './documents/views/shared.js';

export type NodeResult =
  | { kind: 'wait' }
  | {
      kind: 'complete';
      outcome: string;
      comment?: string;
      values?: JsonObject;
      save?: JsonObject;
    }
  | { kind: 'reject' | 'return' | 'cancel'; comment?: string };
export type PluginPreviewResults = ReadonlyMap<
  string,
  Exclude<NodeResult, { kind: 'wait' }>
>;
export interface ApprovalNodeContext<T> {
  db: DatabaseConnection;
  afterCommit(callback: () => void | Promise<void>): void;
  nodeRun: NodeRunRow;
  documentId: string;
  initiatorId: string;
  values: Readonly<JsonObject>;
  compiled: T;
}
export interface ApprovalNodeType<C = unknown, T = unknown> {
  type: string;
  schema: JsonSchema;
  outcomes: readonly string[];
  /** Opt in only for results safe for every document viewer. */
  publishResults?: boolean;
  resultFields?(
    config: C,
  ): Readonly<Record<string, import('../shared/expressions.js').ValueType>>;
  hasProcessed?(
    this: void,
    db: DatabaseConnection,
    run: NodeRunRow,
  ): Promise<boolean>;
  compile(config: C, context: { key: string }): T;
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
    context: { initiatorId: string; record: Readonly<Record<string, unknown>> },
  ): Promise<{ outcome?: string; values?: JsonObject; description?: string }>;
  view?(run: NodeRunRow, viewer: Viewer): Promise<unknown>;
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
