/** The department tree the pages draw from the flat department list, and the move checks the tree can answer. */
import type { DepartmentView } from './api.js';

export interface DepartmentNode {
  readonly department: DepartmentView;
  readonly children: readonly DepartmentNode[];
  readonly depth: number;
}

export interface DepartmentTree {
  readonly roots: readonly DepartmentNode[];
  readonly byId: ReadonlyMap<string, DepartmentView>;
  readonly children: ReadonlyMap<string, readonly DepartmentView[]>;
}

/** The list arrives sorted by `sort`, then name, so siblings keep that order. */
export function buildTree(
  departments: readonly DepartmentView[],
): DepartmentTree {
  const byId = new Map(departments.map((row) => [row.id, row]));
  const children = new Map<string, DepartmentView[]>();
  for (const row of departments) {
    if (row.parentId === null || !byId.has(row.parentId)) continue;
    const list = children.get(row.parentId) ?? [];
    list.push(row);
    children.set(row.parentId, list);
  }
  const node = (department: DepartmentView, depth: number): DepartmentNode => ({
    department,
    depth,
    children: (children.get(department.id) ?? []).map((child) =>
      node(child, depth + 1),
    ),
  });
  return {
    byId,
    children,
    roots: departments
      .filter((row) => row.parentId === null || !byId.has(row.parentId))
      .map((row) => node(row, 0)),
  };
}

/** Names from the root down to the department. */
export function departmentPath(tree: DepartmentTree, id: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  let current = tree.byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current =
      current.parentId === null ? undefined : tree.byId.get(current.parentId);
  }
  return names;
}

export function isDescendant(
  tree: DepartmentTree,
  ancestorId: string,
  id: string,
): boolean {
  let current = tree.byId.get(id);
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    if (current.id === ancestorId) return true;
    seen.add(current.id);
    current =
      current.parentId === null ? undefined : tree.byId.get(current.parentId);
  }
  return false;
}

export type MoveBlock =
  | 'ROOT_DEPARTMENT_LOCKED'
  | 'INVALID_PARENT'
  | 'DEPARTMENT_NAME_TAKEN'
  | 'SAME_PARENT';

/**
 * Why `id` cannot move under `parentId`, or undefined when it can: the root stays where it is, a department
 * cannot move under itself or its descendants, and siblings keep distinct names. The server checks again.
 */
export function moveBlock(
  tree: DepartmentTree,
  id: string,
  parentId: string,
): MoveBlock | undefined {
  const department = tree.byId.get(id);
  if (!department || department.parentId === null)
    return 'ROOT_DEPARTMENT_LOCKED';
  if (isDescendant(tree, id, parentId)) return 'INVALID_PARENT';
  if (department.parentId === parentId) return 'SAME_PARENT';
  if (
    (tree.children.get(parentId) ?? []).some(
      (row) => row.id !== id && row.name === department.name,
    )
  )
    return 'DEPARTMENT_NAME_TAKEN';
  return undefined;
}

/**
 * Why a department cannot be deleted, or undefined when it can: not the root, no child departments and no
 * active assignments. Assignments left by deleted accounts count even though no member is shown for them.
 */
export function deleteBlock(
  tree: DepartmentTree,
  id: string,
):
  | 'ROOT_DEPARTMENT_LOCKED'
  | 'HAS_CHILDREN'
  | 'HAS_MEMBERS'
  | 'HAS_DELETED_ACCOUNTS'
  | undefined {
  const department = tree.byId.get(id);
  if (!department || department.parentId === null)
    return 'ROOT_DEPARTMENT_LOCKED';
  if ((tree.children.get(id) ?? []).length > 0) return 'HAS_CHILDREN';
  if (department.memberCount > 0) return 'HAS_MEMBERS';
  if (department.hasAssignments) return 'HAS_DELETED_ACCOUNTS';
  return undefined;
}

/** Departments whose name contains `q`, with their ancestors so each match keeps its place in the tree. */
export function filterTree(
  tree: DepartmentTree,
  q: string,
): { readonly roots: readonly DepartmentNode[]; readonly matches: number } {
  const term = q.trim().toLowerCase();
  if (!term) return { roots: tree.roots, matches: -1 };
  let matches = 0;
  const keep = (node: DepartmentNode): DepartmentNode | undefined => {
    const children = node.children
      .map(keep)
      .filter((child): child is DepartmentNode => child !== undefined);
    const matched = node.department.name.toLowerCase().includes(term);
    if (matched) matches += 1;
    return matched || children.length ? { ...node, children } : undefined;
  };
  const roots = tree.roots
    .map(keep)
    .filter((node): node is DepartmentNode => node !== undefined);
  return { roots, matches };
}
