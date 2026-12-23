import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';
import type { ApprovalProblem } from '../shared/definition/problems.js';
import { nodeType } from '../shared/definition/node-types.js';
import type { JsonSchema } from '../shared/schemas/types.js';
import type { ApprovalCheckContext } from './definitions/check.js';
import type { NodeRunRow } from './engine/rows.js';
import type { Viewer } from './documents/views/shared.js';

export type NodeResult =
  | { kind: 'wait' }
  | { kind: 'complete'; outcome: string; values?: JsonObject }
  | { kind: 'reject' | 'return'; comment?: string };
export interface ApprovalNodeContext<T> {
  db: DatabaseConnection;
  afterCommit(callback: () => void | Promise<void>): void;
  nodeRun: NodeRunRow;
  documentId: string;
  initiatorId: string;
  compiled: T;
}
export interface ApprovalNodeType<C = unknown, T = unknown> {
  type: string;
  schema: JsonSchema;
  outcomes: readonly string[];
  compile(config: C, context: { key: string }): T;
  check?(
    config: C,
    context: ApprovalCheckContext & { path: string },
  ): Promise<readonly ApprovalProblem[]>;
  enter(context: ApprovalNodeContext<T>): Promise<NodeResult>;
  leave?(
    context: ApprovalNodeContext<T>,
    reason: 'completed' | 'cancelled',
  ): Promise<void>;
  preview?(
    compiled: T,
    context: { initiatorId: string; record: Readonly<Record<string, unknown>> },
  ): Promise<{ outcome?: string; description?: string }>;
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
  skipEnabled?: boolean;
  skipInitiator?: boolean;
}
