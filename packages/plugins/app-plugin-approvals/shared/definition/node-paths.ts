import type { FlowNode } from './types.js';
/** Where a node sits: the path of indexes through branches, as `[nodeIndex, branchIndex, nodeIndex, …]`. */
export type NodePath = readonly number[];

export interface PlacedNode {
  readonly node: FlowNode;
  readonly path: NodePath;
  /** The JSON Pointer of the node in flow.json. */
  readonly pointer: string;
  /** The key of the container step that holds the node as one of its children. */
  readonly containerKey?: string;
}

/** The child steps a plugin's container step holds in `config.branches[].node`; none for any other step. */
export function containerBranches(
  node: unknown,
): { node: FlowNode; when?: string; index: number }[] {
  const config = (node as { config?: { branches?: unknown } } | null)?.config;
  if (!Array.isArray(config?.branches)) return [];
  return config.branches.flatMap(
    (branch: { node?: FlowNode; when?: string }, index) =>
      branch?.node && typeof branch.node === 'object'
        ? [{ node: branch.node, when: branch.when, index }]
        : [],
  );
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
    for (const child of containerBranches(node))
      yield {
        node: child.node,
        path: [...here, child.index, 0],
        pointer: `${at}/config/branches/${child.index}/node`,
        containerKey: node.key,
      };
    if (node.type === 'branch')
      for (const [branchIndex, branch] of entriesOf(node.branches))
        yield* placedNodes(
          branch?.nodes ?? [],
          [...here, branchIndex],
          `${at}/branches/${branchIndex}`,
        );
  }
}
