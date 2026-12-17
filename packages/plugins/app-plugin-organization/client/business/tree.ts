import type { DepartmentOption } from '../../shared/business.js';
import type { DepartmentTreeNode } from './types.js';

interface MutableNode {
  department: DepartmentOption;
  depth: number;
  children: MutableNode[];
}

/**
 * Assembles a forest from options in response order. A department whose parent is not among the options (hidden from
 * this user) becomes a root, so nothing is lost and no hidden name is invented.
 */
export function buildDepartmentTree(options: readonly DepartmentOption[]): {
  readonly roots: readonly DepartmentTreeNode[];
  readonly nodes: ReadonlyMap<string, DepartmentTreeNode>;
} {
  const nodes = new Map<string, MutableNode>();
  for (const department of options)
    if (!nodes.has(department.id))
      nodes.set(department.id, { department, depth: 0, children: [] });
  const roots: MutableNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.department.parentId
      ? nodes.get(node.department.parentId)
      : undefined;
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  // Walk from the roots; anything unreachable (a parent cycle) is promoted to a root rather than dropped.
  const reached = new Set<MutableNode>();
  const walk = (list: MutableNode[], depth: number) => {
    const stack = list.map((node) => [node, depth] as const);
    while (stack.length) {
      const [node, level] = stack.pop()!;
      if (reached.has(node)) continue;
      reached.add(node);
      node.depth = level;
      for (const child of node.children) stack.push([child, level + 1]);
    }
  };
  walk(roots, 0);
  for (const node of nodes.values()) {
    if (reached.has(node)) continue;
    for (const other of nodes.values())
      other.children = other.children.filter((child) => child !== node);
    roots.push(node);
    walk([node], 0);
  }
  return { roots, nodes };
}

/** The IDs a selection covers, including active descendants when asked. */
export function coveredIds(
  nodes: ReadonlyMap<string, DepartmentTreeNode>,
  ids: readonly string[],
  includeDescendants: boolean,
): ReadonlySet<string> {
  const covered = new Set(ids);
  if (!includeDescendants) return covered;
  const stack = ids.flatMap((id) => nodes.get(id)?.children ?? []);
  while (stack.length) {
    const node = stack.pop()!;
    if (covered.has(node.department.id)) continue;
    covered.add(node.department.id);
    stack.push(...node.children);
  }
  return covered;
}
