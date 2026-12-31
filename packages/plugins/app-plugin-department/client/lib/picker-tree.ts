/** A flat department list arranged as a tree, with the lookups the pickers need. */
export interface TreeItem {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
}

export interface TreeNode<T extends TreeItem> {
  readonly item: T;
  readonly depth: number;
  readonly children: readonly TreeNode<T>[];
}

/**
 * Builds the tree in the order the list gives. A department whose parent is missing from the list is shown at the top
 * level, so a partial list (such as a source's ancestors) never hides an entry.
 */
export function buildTree<T extends TreeItem>(
  items: readonly T[],
): readonly TreeNode<T>[] {
  const ids = new Set(items.map((item) => item.id));
  const children = new Map<string | null, T[]>();
  for (const item of items) {
    const parent =
      item.parentId !== null && ids.has(item.parentId) ? item.parentId : null;
    const list = children.get(parent) ?? [];
    list.push(item);
    children.set(parent, list);
  }
  const seen = new Set<string>();
  const build = (parent: string | null, depth: number): TreeNode<T>[] =>
    (children.get(parent) ?? [])
      .filter((item) => !seen.has(item.id) && seen.add(item.id))
      .map((item) => ({
        item,
        depth,
        children: build(item.id, depth + 1),
      }));
  return build(null, 0);
}

/** The department and every department below it. */
export function descendantIds(
  items: readonly TreeItem[],
  rootId: string,
): ReadonlySet<string> {
  const result = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const item of items)
      if (
        item.parentId !== null &&
        result.has(item.parentId) &&
        !result.has(item.id)
      ) {
        result.add(item.id);
        grew = true;
      }
  }
  return result;
}

/**
 * Keeps the departments whose name contains the search text, with their ancestors so each match keeps its place.
 * Matching ignores case and surrounding spaces; an empty search keeps everything.
 */
export function filterTree<T extends TreeItem>(
  items: readonly T[],
  search: string,
): readonly T[] {
  const text = search.trim().toLocaleLowerCase();
  if (!text) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const keep = new Set<string>();
  for (const item of items) {
    if (!item.name.toLocaleLowerCase().includes(text)) continue;
    let current: T | undefined = item;
    while (current && !keep.has(current.id)) {
      keep.add(current.id);
      current =
        current.parentId === null ? undefined : byId.get(current.parentId);
    }
  }
  return items.filter((item) => keep.has(item.id));
}
