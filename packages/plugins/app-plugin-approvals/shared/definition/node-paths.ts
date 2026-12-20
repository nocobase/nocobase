import type { FlowNode } from './types.js';
/** Where a node sits: the path of indexes through branches, as `[nodeIndex, branchIndex, nodeIndex, …]`. */
export type NodePath = readonly number[];

export interface PlacedNode {
  readonly node: FlowNode;
  readonly path: NodePath;
  /** The JSON Pointer of the node in flow.json. */
  readonly pointer: string;
}

export function* placedNodes(
  nodes: readonly FlowNode[],
  path: NodePath = [],
  pointer = '',
): Generator<PlacedNode> {
  for (const [index, node] of nodes.entries()) {
    const here = [...path, index];
    const at = `${pointer}/nodes/${index}`;
    yield { node, path: here, pointer: at };
    if (node.type === 'branch')
      for (const [branchIndex, branch] of (node.branches ?? []).entries())
        yield* placedNodes(
          branch.nodes ?? [],
          [...here, branchIndex],
          `${at}/branches/${branchIndex}`,
        );
  }
}
