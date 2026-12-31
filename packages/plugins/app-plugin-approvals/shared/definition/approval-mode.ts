import type { ApproveNode } from './types.js';

export type ApprovalMode = string;

type NodePolicy = Pick<ApproveNode, 'mode' | 'sequential'>;

export function settlementMode(node: NodePolicy): ApprovalMode {
  return node.mode === 'seq' ? 'all' : (node.mode ?? 'any');
}

export function isSequential(node: NodePolicy): boolean {
  return (
    node.mode === 'seq' || (node.mode === 'all' && node.sequential === true)
  );
}
