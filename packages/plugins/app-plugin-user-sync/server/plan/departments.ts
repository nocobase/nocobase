import type { ItemChange, ItemNote } from '../../shared/runs.js';
import {
  NEW_CONTAINER,
  type DepartmentEntry,
  type DepartmentKey,
  type DepartmentPlacement,
  type DepartmentPlan,
  type DepartmentReview,
  type DepartmentsPlan,
  type DepartmentTree,
  type DirectoryBase,
  type PlannedDepartment,
} from './types.js';

export const DEPARTMENT_NAME_LENGTH = 100;

export interface DepartmentPlanInput {
  readonly placement: DepartmentPlacement;
  /** Everything was read, so what is missing has left the source. */
  readonly complete: boolean;
  readonly base: DirectoryBase;
  readonly departments: readonly DepartmentEntry[];
}

export interface DepartmentsReviewed extends DepartmentsPlan {
  /** The positions in the input whose new name for the existing department cannot be used. */
  readonly invalidNames: readonly number[];
}

/** The parent department is gone or lies below a department of the source, so nothing has a place. */
export class DepartmentPlacementError extends Error {
  public override readonly name: string = 'DepartmentPlacementError';
}

/** The department the settings ask for cannot be created: another one below the same parent has its name. */
export class DepartmentNameTakenError extends Error {
  public override readonly name: string = 'DepartmentNameTakenError';
}

/** A department of the source, with what the first steps found out about it. */
interface Node {
  readonly index: number;
  readonly entry: DepartmentEntry;
  readonly externalId: string;
  readonly sourceParentId: string | null;
  readonly name: string;
  readonly converted: boolean;
  readonly invalid: boolean;
  readonly key: DepartmentKey;
  /** It exists already. */
  readonly known: boolean;
}

type MutableTree = Map<
  DepartmentKey,
  { name: string; parentId: DepartmentKey | null }
>;

/** Names are the same whatever their case and the spaces around them. */
export const nameKey = (name: string): string => name.trim().toLowerCase();

/** Two departments cannot have the same one. */
export const placeKey = (
  parentId: DepartmentKey | null,
  name: string,
): string => `${parentId ?? ''}/${nameKey(name)}`;

/**
 * Works out where every department of the source goes. Conflicts are looked for in the finished tree, so departments
 * that swap their names do not conflict. The same input always leads to the same plan.
 */
export function planDepartments(
  input: DepartmentPlanInput,
): DepartmentsReviewed {
  const { base, placement } = input;
  const before: DepartmentTree = new Map(
    base.departments.map(({ id, name, parentId }) => [id, { name, parentId }]),
  );
  if (placement.parentId !== null && !before.has(placement.parentId))
    throw new DepartmentPlacementError();
  const { root, container } = rootOf(input, before);
  const nodes = nodesOf(input, before);
  const parentKeyOf = ({ sourceParentId }: Node): DepartmentKey | null =>
    sourceParentId === null ? root : nodes.get(sourceParentId)!.key;

  const treeWithout = (skipped: ReadonlySet<Node>): MutableTree => {
    const tree: MutableTree = new Map(before);
    if (container !== null)
      tree.set(NEW_CONTAINER, {
        name: container,
        parentId: placement.parentId,
      });
    for (const node of nodes.values())
      if (!skipped.has(node))
        tree.set(node.key, { name: node.name, parentId: parentKeyOf(node) });
    return tree;
  };
  /** Each department to sync whose place somebody else has, with who that is. */
  const conflictsIn = (
    tree: DepartmentTree,
    skipped: ReadonlySet<Node>,
  ): Map<Node, string> => {
    const synced = new Set(
      [...nodes.values()].filter((n) => !skipped.has(n)).map(({ key }) => key),
    );
    const others = new Map<string, string[]>();
    for (const [key, { name, parentId }] of tree) {
      if (synced.has(key)) continue;
      const place = placeKey(parentId, name);
      others.set(place, [...(others.get(place) ?? []), key]);
    }
    const found = new Map<Node, string>();
    for (const node of nodes.values()) {
      if (skipped.has(node)) continue;
      const taken = others.get(placeKey(parentKeyOf(node), node.name));
      // Two of them can differ in case only; the one with exactly this name is in the way then.
      if (taken)
        found.set(
          node,
          taken.find((key) => tree.get(key)!.name === node.name) ?? taken[0],
        );
    }
    return found;
  };

  const barred = [...nodes.values()].filter(
    ({ entry, invalid }) => invalid || entry.alwaysIgnored,
  );
  // What has to be reviewed does not depend on what was chosen: as if everything that can be renamed was.
  const reviews = new Map<Node, DepartmentReview>();
  let skipped = withDescendants(nodes, barred);
  for (;;) {
    const found = [...conflictsIn(treeWithout(skipped), skipped)].filter(
      ([node]) => !reviews.has(node),
    );
    if (found.length === 0) break;
    for (const [node, existingId] of found)
      reviews.set(node, {
        existingId,
        owner: base.owners[existingId] ?? null,
      });
    skipped = withDescendants(nodes, [
      ...barred,
      ...[...reviews].flatMap(([node, { owner }]) =>
        owner === null ? [] : [node],
      ),
    ]);
  }

  if (hasLoop(treeWithout(skipped))) throw new DepartmentPlacementError();

  const renames = new Map<Node, { id: string; newName: string }>();
  for (const [node, { existingId, owner }] of reviews) {
    const { choice } = node.entry;
    if (choice?.action === 'rename' && owner === null)
      renames.set(node, {
        id: existingId,
        newName: (choice.newName ?? '').trim(),
      });
  }
  const ignored = new Set(
    [...reviews.keys()].filter((node) => !renames.has(node)),
  );
  // A department that keeps its place because it is ignored can be in the way of another one.
  for (;;) {
    skipped = withDescendants(nodes, [...barred, ...ignored]);
    const found = [...conflictsIn(treeWithout(skipped), skipped).keys()].filter(
      (node) => !renames.has(node),
    );
    if (found.length === 0) break;
    for (const node of found) ignored.add(node);
  }
  const after = treeWithout(skipped);
  if (hasLoop(after)) throw new DepartmentPlacementError();
  const applied = [...renames].filter(([node]) => !skipped.has(node));
  for (const [, { id, newName }] of applied)
    after.set(id, { ...after.get(id)!, name: newName });

  const paths = pathsOf(after);
  const pathsBefore = pathsOf(before);
  const named = (names: readonly string[]): string | null =>
    names.join(' / ') || null;
  const names: DepartmentsPlan['names'] = {
    from: (key) => named(pathsBefore(key)),
    to: (key) => named(paths(key)),
    path: paths,
  };
  const items = input.departments.map((entry): PlannedDepartment => {
    const node = nodes.get(entry.externalId);
    if (!node) return missing(input, entry, before, paths);
    const rename = skipped.has(node) ? undefined : renames.get(node);
    return {
      ...planOne(
        { input, before, root, node, paths, names, skipped, nodes },
        parentKeyOf(node),
        rename,
      ),
      review: reviews.get(node) ?? null,
    };
  });
  const targets = new Map<string, DepartmentKey>();
  for (const node of nodes.values())
    if (!skipped.has(node) || node.known)
      targets.set(node.externalId, node.key);
  return {
    items,
    root,
    container,
    targets,
    sourceNames: new Map(
      [...nodes.values()].map(({ externalId, name }) => [externalId, name]),
    ),
    before,
    after,
    names,
    leaders: base.leaders,
    invalidNames: invalidNames(after, applied),
  };
}

/** The names above each department and its own, from the top. */
export function pathsOf(
  tree: DepartmentTree,
): (key: DepartmentKey | null) => readonly string[] {
  const known = new Map<DepartmentKey, readonly string[]>();
  const path = (key: DepartmentKey | null): readonly string[] => {
    if (key === null) return [];
    const found = known.get(key);
    if (found) return found;
    const department = tree.get(key);
    const names = department
      ? [...path(department.parentId), department.name]
      : [];
    known.set(key, names);
    return names;
  };
  return path;
}

export function hasLoop(tree: DepartmentTree): boolean {
  const fine = new Set<DepartmentKey>();
  for (const start of tree.keys()) {
    const trail = new Set<DepartmentKey>();
    let key: DepartmentKey | null | undefined = start;
    while (key && !fine.has(key)) {
      if (trail.has(key)) return true;
      trail.add(key);
      key = tree.get(key)?.parentId;
    }
    for (const seen of trail) fine.add(seen);
  }
  return false;
}

export const isDepartmentName = (name: string): boolean =>
  name.trim() !== '' &&
  name.trim().length <= DEPARTMENT_NAME_LENGTH &&
  !name.includes('/');

/**
 * What the source's settings ask for was created when they were saved, and is found again after it was renamed or moved.
 * It is only created here when it was deleted since, or when the settings were not saved by the application.
 */
function rootOf(
  { base, placement }: DepartmentPlanInput,
  before: DepartmentTree,
): { root: DepartmentKey | null; container: string | null } {
  const { parentId, containerName } = placement;
  if (containerName === null) return { root: parentId, container: null };
  if (base.containerId !== null && before.has(base.containerId))
    return { root: base.containerId, container: null };
  const wanted = placeKey(parentId, containerName);
  for (const department of before.values())
    if (placeKey(department.parentId, department.name) === wanted)
      throw new DepartmentNameTakenError();
  return { root: NEW_CONTAINER, container: containerName };
}

function nodesOf(
  { base, departments }: DepartmentPlanInput,
  before: DepartmentTree,
): ReadonlyMap<string, Node> {
  const places = new Map<string, number>();
  const cleaned = departments.map(({ department }) => {
    if (!department) return null;
    const name = department.name.trim().replaceAll('/', '／');
    const place = placeKey(department.parentId, name);
    places.set(place, (places.get(place) ?? 0) + 1);
    return { name, place };
  });
  const nodes = new Map<string, Node>();
  departments.forEach((entry, index) => {
    const { department, externalId } = entry;
    const clean = cleaned[index];
    if (!department || !clean) return;
    const mapped = Object.hasOwn(base.mapped, externalId)
      ? base.mapped[externalId]
      : undefined;
    const known = mapped !== undefined && before.has(mapped);
    nodes.set(externalId, {
      index,
      entry,
      externalId,
      sourceParentId: department.parentId,
      name: clean.name,
      converted: department.name.includes('/'),
      invalid: !isDepartmentName(clean.name) || places.get(clean.place)! > 1,
      key: known ? mapped : `+${externalId}`,
      known,
    });
  });
  return nodes;
}

function withDescendants(
  nodes: ReadonlyMap<string, Node>,
  roots: Iterable<Node>,
): Set<Node> {
  const skipped = new Set(roots);
  const open = new Map<Node, boolean>();
  const isSkipped = (node: Node): boolean => {
    const known = open.get(node);
    if (known !== undefined) return known;
    const parent =
      node.sourceParentId === null ? undefined : nodes.get(node.sourceParentId);
    const result = skipped.has(node) || (!!parent && isSkipped(parent));
    open.set(node, result);
    return result;
  };
  for (const node of nodes.values()) if (isSkipped(node)) skipped.add(node);
  return skipped;
}

function planOne(
  {
    input: { base },
    before,
    root,
    node,
    paths,
    names,
    skipped,
    nodes,
  }: {
    readonly input: DepartmentPlanInput;
    readonly before: DepartmentTree;
    readonly root: DepartmentKey | null;
    readonly node: Node;
    readonly paths: ReturnType<typeof pathsOf>;
    readonly names: DepartmentsPlan['names'];
    readonly skipped: ReadonlySet<Node>;
    readonly nodes: ReadonlyMap<string, Node>;
  },
  parentKey: DepartmentKey | null,
  rename: { id: string; newName: string } | undefined,
): Omit<PlannedDepartment, 'review'> {
  const { entry, name, known, key } = node;
  const current = known ? before.get(key)! : undefined;
  if (skipped.has(node)) {
    const at = current ?? { name, parentId: null };
    const stays = {
      changes: [],
      // One that does not exist is shown where it would have gone.
      path: current
        ? paths(key).slice(0, -1)
        : skippedPath(node, nodes, skipped, paths, root),
      plan: {
        action: 'none',
        key: known ? key : null,
        name: at.name,
        parentKey: at.parentId,
      } satisfies DepartmentPlan,
    };
    const stay: ItemNote[] = known ? [{ code: 'DEPARTMENT_STAY' }] : [];
    if (entry.alwaysIgnored)
      return {
        ...stays,
        result: 'ignore',
        notes: [{ code: 'IGNORED_ALWAYS' }, ...stay],
      };
    if (node.invalid)
      return {
        ...stays,
        result: 'error',
        notes: [{ code: 'DEPARTMENT_NAME_INVALID' }],
      };
    const parent = nodes.get(node.sourceParentId ?? '');
    // Whatever is below an ignored department follows it and is not counted.
    if (parent && skipped.has(parent))
      return {
        ...stays,
        result: null,
        notes: [{ code: 'PARENT_SKIPPED', params: { name: parent.name } }],
      };
    return {
      ...stays,
      result: 'ignore',
      notes: [
        {
          code:
            entry.choice?.action === 'ignoreAlways'
              ? 'IGNORED_ALWAYS'
              : 'IGNORED_ONCE',
        },
        ...stay,
      ],
    };
  }

  const notes: ItemNote[] = [];
  const changes: ItemChange[] = [];
  if (current && current.name !== name)
    changes.push({ field: 'name', from: current.name, to: name });
  if (current && current.parentId !== parentKey) {
    changes.push({
      field: 'parent',
      from: names.from(current.parentId),
      to: names.to(parentKey),
    });
    if (movedHere(base, current.parentId))
      notes.push({ code: 'DEPARTMENT_MOVED_BACK' });
  }
  if (!known && Object.hasOwn(base.mapped, node.externalId))
    notes.push({ code: 'DEPARTMENT_RECREATED' });
  if (node.converted && (!current || current.name !== name))
    notes.push({ code: 'DEPARTMENT_NAME_CONVERTED' });
  if (rename)
    notes.push({
      code: 'DEPARTMENT_RENAMED',
      params: {
        oldName: before.get(rename.id)!.name,
        newName: rename.newName,
        memberCount: String(base.members[rename.id] ?? 0),
      },
    });
  const action = !current ? 'create' : changes.length ? 'update' : 'none';
  return {
    result: action === 'none' ? null : action,
    notes,
    changes,
    path: paths(parentKey),
    plan: { action, key, name, parentKey, ...(rename ? { rename } : {}) },
  };
}

/** Whether an administrator put it there: neither the source nor its settings did. */
function movedHere(base: DirectoryBase, parentId: string | null): boolean {
  if (base.lastRoot === undefined || parentId === base.lastRoot) return false;
  return parentId === null || !Object.values(base.mapped).includes(parentId);
}

function skippedPath(
  node: Node,
  nodes: ReadonlyMap<string, Node>,
  skipped: ReadonlySet<Node>,
  paths: ReturnType<typeof pathsOf>,
  root: DepartmentKey | null,
): readonly string[] {
  if (node.sourceParentId === null) return paths(root);
  const parent = nodes.get(node.sourceParentId)!;
  if (parent.known || !skipped.has(parent)) return paths(parent.key);
  return [...skippedPath(parent, nodes, skipped, paths, root), parent.name];
}

/** Synced before and no longer in the source. It is kept; only the administrator is told. */
function missing(
  { base, complete }: DepartmentPlanInput,
  { externalId }: DepartmentEntry,
  before: DepartmentTree,
  paths: ReturnType<typeof pathsOf>,
): PlannedDepartment {
  const id = Object.hasOwn(base.mapped, externalId)
    ? base.mapped[externalId]
    : undefined;
  const current = id === undefined ? undefined : before.get(id);
  const known = id !== undefined && current !== undefined;
  return {
    result: known && complete ? 'reminder' : null,
    notes: known && complete ? [{ code: 'SOURCE_MISSING' }] : [],
    changes: [],
    path: known ? paths(id).slice(0, -1) : [],
    plan: {
      action: 'none',
      key: known ? id : null,
      name: current?.name ?? '',
      parentKey: current?.parentId ?? null,
    },
    review: null,
  };
}

function invalidNames(
  after: DepartmentTree,
  renames: readonly (readonly [Node, { id: string; newName: string }])[],
): number[] {
  if (renames.length === 0) return [];
  const places = new Map<string, number>();
  for (const { name, parentId } of after.values()) {
    const place = placeKey(parentId, name);
    places.set(place, (places.get(place) ?? 0) + 1);
  }
  return renames
    .filter(
      ([, { id, newName }]) =>
        !isDepartmentName(newName) ||
        places.get(placeKey(after.get(id)!.parentId, newName))! > 1,
    )
    .map(([{ index }]) => index);
}
