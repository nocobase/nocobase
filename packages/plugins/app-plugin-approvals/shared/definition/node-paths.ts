import type { FlowNode } from './types.js';
/** Where a node sits: the path of indexes through branches, as `[nodeIndex, branchIndex, nodeIndex, …]`. */
export type NodePath = readonly number[];

export interface PlacedNode {
  readonly node: FlowNode;
  readonly path: NodePath;
  /** The JSON Pointer of the node in flow.json. */
  readonly pointer: string;
}

// Draft checks can run before flow.json passes schema validation.
function entriesOf<T>(items: readonly T[] | undefined) {
  return Array.isArray(items) ? (items as readonly T[]).entries() : [];
}

export function* placedNodes(
  nodes: readonly FlowNode[],
  path: NodePath = [],
  pointer = '',
): Generator<PlacedNode> {
  for (const [index, node] of entriesOf(nodes)) {
    if (!node) continue;
    const here = [...path, index];
    const at = `${pointer}/nodes/${index}`;
    yield { node, path: here, pointer: at };
    if (node.type === 'branch')
      for (const [branchIndex, branch] of entriesOf(node.branches))
        yield* placedNodes(
          branch?.nodes ?? [],
          [...here, branchIndex],
          `${at}/branches/${branchIndex}`,
        );
  }
}
