import type { DirectoryDraft } from '../server/tokens.js';
export interface NodeRow {
  id: string;
  name: string;
  parentId: string | null;
  sort: number;
  deletedAt: Date | string | null;
  recordsDisposition: string | null;
  recordsTransferredToId: string | null;
}
export interface ScopeEntry {
  ancestorId: string;
  departmentId: string;
  mode: 'self' | 'below';
}
export function computeScopeEntries(
  tree: Map<string, NodeRow>,
  ids: Iterable<string> = tree.keys(),
): ScopeEntry[] {
  const entries: ScopeEntry[] = [];
  for (const departmentId of ids) {
    let row = tree.get(departmentId);
    const seen = new Set<string>();
    while (
      row?.deletedAt &&
      row.recordsDisposition === 'transfer' &&
      !seen.has(row.id)
    ) {
      seen.add(row.id);
      row = tree.get(row.recordsTransferredToId ?? '');
    }
    let mode: ScopeEntry['mode'] = 'self';
    while (row && !row.deletedAt && !seen.has(row.id)) {
      seen.add(row.id);
      entries.push({ ancestorId: row.id, departmentId, mode });
      mode = 'below';
      row = tree.get(row.parentId ?? '');
    }
  }
  return entries;
}
type Edges = Map<string, readonly string[]>;
export function reportingGraph(draft: DirectoryDraft): Map<string, Edges> {
  const leaders = new Map<string, string[]>();
  for (const [user, rows] of draft.assignments)
    for (const row of rows)
      if (row.isLeader) {
        const list = leaders.get(row.departmentId) ?? [];
        list.push(user);
        leaders.set(row.departmentId, list);
      }
  const edges: Edges = new Map();
  for (const [user, rows] of draft.assignments) {
    const primary = rows.find((r) => r.isPrimary);
    if (!primary) continue;
    const path = draft.departments.get(primary.departmentId)?.ancestorIds ?? [];
    for (const id of [
      ...path,
      ...(primary.isLeader ? [] : [primary.departmentId]),
    ].reverse()) {
      const targets = leaders.get(id)?.filter((x) => x !== user);
      if (targets?.length) {
        edges.set(user, targets);
        break;
      }
    }
  }
  return new Map([...draft.superiorEdges, ['department', edges]]);
}
// Iterative Kosaraju. Keep edge types until the final comparison, even when the endpoints coincide.
export function findCycle(
  before: Map<string, Edges>,
  after: Map<string, Edges>,
): string[] | undefined {
  return findCycles(before, after).next().value;
}
export function* findCycles(
  before: Map<string, Edges>,
  after: Map<string, Edges>,
): Generator<string[], undefined> {
  const graph = new Map<string, string[]>(),
    reverse = new Map<string, string[]>();
  function add(map: Map<string, string[]>, a: string, b: string) {
    const list = map.get(a) ?? [];
    list.push(b);
    map.set(a, list);
  }
  const added: [string, string][] = [];
  for (const [type, edges] of after)
    for (const [a, list] of edges) {
      const old = new Set(before.get(type)?.get(a));
      for (const b of list) {
        add(graph, a, b);
        add(reverse, b, a);
        if (!old.has(b)) added.push([a, b]);
      }
    }
  if (!added.length) return;
  const order: string[] = [],
    seen = new Set<string>();
  for (const root of graph.keys()) {
    const stack: [string, boolean][] = [[root, false]];
    while (stack.length) {
      const [id, done] = stack.pop()!;
      if (done) {
        order.push(id);
        continue;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push([id, true]);
      for (const to of graph.get(id) ?? []) stack.push([to, false]);
    }
  }
  const component = new Map<string, string>();
  for (const root of order.reverse()) {
    const stack = [root];
    while (stack.length) {
      const id = stack.pop()!;
      if (component.has(id)) continue;
      component.set(id, root);
      for (const to of reverse.get(id) ?? []) stack.push(to);
    }
  }
  const reported = new Set<string>();
  for (const [a, b] of added) {
    const root = component.get(a)!;
    if (root !== component.get(b) || reported.has(root)) continue;
    reported.add(root);
    const queue = [b],
      prev = new Map([[b, b]]);
    for (const id of queue) {
      if (id === a) break;
      for (const to of graph.get(id) ?? [])
        if (!prev.has(to)) {
          prev.set(to, id);
          queue.push(to);
        }
    }
    const chain = [a];
    while (chain.at(-1) !== b) chain.push(prev.get(chain.at(-1)!)!);
    yield [...chain, a].reverse();
  }
}
