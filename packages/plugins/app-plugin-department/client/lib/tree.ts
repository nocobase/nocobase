import type { TreeDepartment } from './api.js';

/** The department tree as the pages walk it: children in order, paths from the top and descendants. */
export interface DepartmentIndex {
  readonly byId: ReadonlyMap<string, TreeDepartment>;
  readonly roots: readonly TreeDepartment[];
  children(id: string): readonly TreeDepartment[];
  /** "Research/Platform", the names from the top-level department down. */
  path(id: string): string;
  /** The department and every department below it. */
  subtree(id: string): ReadonlySet<string>;
  /** Every department in display order with its depth, the order the tree and the pickers list them. */
  readonly ordered: readonly {
    readonly department: TreeDepartment;
    readonly depth: number;
  }[];
}

const bySort = (a: TreeDepartment, b: TreeDepartment): number =>
  a.sort - b.sort || a.name.localeCompare(b.name);

export function indexDepartments(
  departments: readonly TreeDepartment[],
): DepartmentIndex {
  const byId = new Map(departments.map((item) => [item.id, item]));
  const childMap = new Map<string, TreeDepartment[]>();
  const roots: TreeDepartment[] = [];
  for (const item of departments) {
    // A parent outside the list (deleted or not visible) leaves the department at the top.
    if (item.parentId && byId.has(item.parentId)) {
      const list = childMap.get(item.parentId) ?? [];
      list.push(item);
      childMap.set(item.parentId, list);
    } else roots.push(item);
  }
  roots.sort(bySort);
  for (const list of childMap.values()) list.sort(bySort);
  const ordered: { department: TreeDepartment; depth: number }[] = [];
  const visit = (items: readonly TreeDepartment[], depth: number) => {
    for (const item of items) {
      ordered.push({ department: item, depth });
      visit(childMap.get(item.id) ?? [], depth + 1);
    }
  };
  visit(roots, 0);
  const paths = new Map<string, string>();
  const path = (id: string): string => {
    const known = paths.get(id);
    if (known !== undefined) return known;
    const names: string[] = [];
    const seen = new Set<string>();
    for (
      let current = byId.get(id);
      current && !seen.has(current.id);
      current = current.parentId ? byId.get(current.parentId) : undefined
    ) {
      seen.add(current.id);
      names.unshift(current.name);
    }
    const value = names.join('/');
    paths.set(id, value);
    return value;
  };
  return {
    byId,
    roots,
    ordered,
    children: (id) => childMap.get(id) ?? [],
    path,
    subtree: (id) => {
      const result = new Set<string>();
      const stack = [id];
      while (stack.length) {
        const next = stack.pop()!;
        if (result.has(next)) continue;
        result.add(next);
        for (const child of childMap.get(next) ?? []) stack.push(child.id);
      }
      return result;
    },
  };
}
