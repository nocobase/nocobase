import { NOTIFICATIONS_FILE } from '../../shared/definition.js';
import {
  containerBranches,
  placedNodes,
  type NodePath,
  type PlacedNode,
} from '../../shared/definition.js';
export {
  containerBranches,
  placedNodes,
  type NodePath,
  type PlacedNode,
} from '../../shared/definition.js';
/**
 * The designer's view of a draft's files (flow-json.md, package.md section 2): reading and writing flow.json,
 * approval.json and permissions.json, placing and removing nodes, and attaching the check's problems to the nodes they
 * are about. Every edit returns new objects; the draft hook writes them back as files.
 */
import type {
  ApprovalInfo,
  Branch,
  FieldPermissions,
  Flow,
  FlowNode,
} from '../../shared/definition.js';
import type { PluginNode } from '../../shared/definition/types.js';
import type { ApprovalProblem } from '../../shared/definition.js';
import {
  parseExpression,
  referencedFields,
  type ExpressionNode,
  type Literal,
} from '../../shared/definition.js';

export type { ApprovalInfo, Branch, FieldPermissions, Flow, FlowNode };

export type NodeType = FlowNode['type'];
export type HandlingNode = Extract<FlowNode, { type: 'approve' | 'handle' }>;

export const FLOW_FILE = 'flow.json';
export const APPROVAL_FILE = 'approval.json';
export const PERMISSIONS_FILE = 'permissions.json';

/** The files written the way the server writes them, so a save changes no more than it must. */
export const fileText = (value: unknown): string =>
  `${JSON.stringify(value, null, 2)}\n`;

export function parseFile<T>(text: string | undefined): T | undefined {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

/** A flow.json the designer can draw: a `nodes` array at least. */
export function readFlow(text: string | undefined): Flow | undefined {
  const flow = parseFile<Flow>(text);
  return flow && typeof flow === 'object' && Array.isArray(flow.nodes)
    ? flow
    : undefined;
}

export function findNode(flow: Flow, key: string): PlacedNode | undefined {
  for (const placed of placedNodes(flow.nodes))
    if (placed.node.key === key) return placed;
  return undefined;
}

/** The nodes that have a column in permissions.json: approve, handle and cc. */
export function columnNodes(flow: Flow): FlowNode[] {
  return [...placedNodes(flow.nodes)]
    .map((placed) => placed.node)
    .filter((node) => ['approve', 'handle', 'cc'].includes(node.type));
}

/** The steps whose outcome a condition at `key` may read, the children of a container before it included. */
export function precedingOutcomes(flow: Flow, key: string): FlowNode[] {
  const path = findNode(flow, key)?.path ?? [];
  const available: FlowNode[] = [];
  let sequence = flow.nodes;
  for (let depth = 0; depth < path.length; depth += 2) {
    const index = path[depth];
    available.push(
      ...sequence
        .slice(0, index)
        .flatMap((node) => [
          ...containerBranches(node).map((child) => child.node),
          node,
        ])
        .filter((node) => node.type !== 'cc'),
    );
    if (depth + 1 < path.length) {
      const branch = sequence[index];
      if (branch.type !== 'branch') break;
      available.push(branch);
      sequence = branch.branches?.[path[depth + 1]]?.nodes ?? [];
    }
  }
  return available;
}

/** The array a slot (`list` = the indexes to a branch, or none for the top level) lives in. */
function listAt(nodes: FlowNode[], list: NodePath): FlowNode[] {
  let current = nodes;
  for (let index = 0; index < list.length; index += 2) {
    const node = current[list[index]];
    if (!node || node.type !== 'branch') throw new Error('No such branch.');
    const branch = node.branches?.[list[index + 1]];
    if (!branch) throw new Error('No such branch.');
    current = branch.nodes;
  }
  return current;
}

/**
 * What holds a container's child: `config.branches[]` of the container in `nodes`, whose `node` is the child. A child
 * has no list of its own, so it is replaced in place and never inserted, moved or removed by itself.
 */
function childSlot(
  nodes: FlowNode[],
  { path, containerKey }: PlacedNode,
): { node: FlowNode<PluginNode> } | undefined {
  if (!containerKey) return undefined;
  const container = listAt(nodes, path.slice(0, -3))[path.at(-3)!];
  const { config } = container as unknown as {
    config: { branches: { node: FlowNode<PluginNode> }[] };
  };
  return config.branches[path.at(-2)!];
}

const clone = <T>(value: T): T => structuredClone(value);

/** A key no node of the flow has yet: `approve`, `approve-2`, … */
export function freshKey(flow: Flow, base: string): string {
  const taken = new Set([...placedNodes(flow.nodes)].map((p) => p.node.key));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1)
    if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** The node a designer adds (ui.md 5.5): an approver or handler to choose, a branch with a fallback, a CC. */
export function newNode(
  flow: Flow,
  type: NodeType,
  names: { node: string; branch: string; otherwise: string },
): FlowNode {
  const key = freshKey(flow, type);
  switch (type) {
    case 'approve':
      return {
        key,
        type,
        name: names.node,
        assignee: [{ type: 'env', params: {} }],
      };
    case 'handle':
      return {
        key,
        type,
        name: names.node,
        assignee: [{ type: 'env', params: {} }],
      };
    case 'cc':
      return { key, type, name: names.node, to: [{ type: 'env', params: {} }] };
    case 'branch':
      return {
        key,
        type,
        name: names.node,
        branches: [
          { key: 'b1', name: names.branch, when: 'true', nodes: [] },
          { key: 'else', name: names.otherwise, else: true, nodes: [] },
        ],
      };
  }
}

/** Inserts `node`, a plugin's included, into the list at `list` (indexes to a branch, or none), before position `at`. */
export function insertNode(
  flow: Flow,
  list: NodePath,
  at: number,
  node: FlowNode<PluginNode>,
): Flow {
  const next = clone(flow);
  const nodes: FlowNode<PluginNode>[] = listAt(next.nodes, list);
  nodes.splice(at, 0, node);
  return next;
}

/** Removes a node with everything inside it. A container's child goes with its branch, so the flow stays as it is. */
export function removeNode(flow: Flow, key: string): Flow {
  const placed = findNode(flow, key);
  if (!placed || placed.containerKey) return flow;
  const next = clone(flow);
  listAt(next.nodes, placed.path.slice(0, -1)).splice(placed.path.at(-1)!, 1);
  return next;
}

/**
 * Whether the node `key` can move to the slot before position `at` of the list at `list` (both as the flow is now):
 * not into itself or one of its own branches, and not to the slots on either side of where it already is. The child of
 * a container neither leaves it nor makes room for another.
 */
export function canMoveNode(
  flow: Flow,
  key: string,
  list: NodePath,
  at: number,
): boolean {
  const placed = findNode(flow, key);
  if (!placed || placed.containerKey) return false;
  const { path } = placed;
  const parent = path.slice(0, -1);
  const index = path.at(-1)!;
  const within =
    list.length >= path.length &&
    path.every((step, depth) => list[depth] === step);
  if (within) return false;
  const sameList =
    list.length === parent.length &&
    parent.every((step, depth) => list[depth] === step);
  if (sameList && (at === index || at === index + 1)) return false;
  try {
    return at >= 0 && at <= listAt(flow.nodes, list).length;
  } catch {
    return false;
  }
}

/**
 * Moves the node `key`, a condition with all its branches, to the slot before position `at` of the list at `list`,
 * both given as the flow is before the move. A move `canMoveNode` refuses returns the flow unchanged.
 */
export function moveNode(
  flow: Flow,
  key: string,
  list: NodePath,
  at: number,
): Flow {
  if (!canMoveNode(flow, key, list, at)) return flow;
  const { path } = findNode(flow, key)!;
  const next = clone(flow);
  // The arrays are found before anything moves, so taking the node out of an enclosing list does not shift the target.
  const target = listAt(next.nodes, list);
  const source = listAt(next.nodes, path.slice(0, -1));
  const index = path.at(-1)!;
  const [node] = source.splice(index, 1);
  target.splice(source === target && index < at ? at - 1 : at, 0, node);
  return next;
}

export function updateNode(
  flow: Flow,
  key: string,
  update: (node: FlowNode) => FlowNode<PluginNode>,
): Flow {
  const placed = findNode(flow, key);
  if (!placed) return flow;
  const next = clone(flow);
  const slot = childSlot(next.nodes, placed);
  if (slot) {
    slot.node = update(slot.node as FlowNode);
    return next;
  }
  const list = listAt(next.nodes, placed.path.slice(0, -1));
  const written: FlowNode<PluginNode>[] = list;
  const index = placed.path.at(-1)!;
  written[index] = update(list[index]);
  return next;
}

/** The keys of every node inside `node`, itself included: what deleting it deletes. */
export function nodeKeysWithin(node: FlowNode): string[] {
  return [...placedNodes([node])].map((placed) => placed.node.key);
}

/** Adds a read column for new nodes and drops the columns of removed ones (ui.md 5.6). */
export function syncColumns(
  permissions: FieldPermissions,
  flow: Flow,
  previous?: Flow,
): FieldPermissions {
  const keys = new Set(columnNodes(flow).map((node) => node.key));
  const existing = new Set(
    previous && columnNodes(previous).map((node) => node.key),
  );
  const added = [...keys].filter((key) => !existing.has(key));
  const fields: FieldPermissions['fields'] = {};
  for (const [field, columns] of Object.entries(permissions.fields)) {
    const next: Record<string, string> = {};
    for (const [column, access] of Object.entries(columns))
      if (column === 'start' || column === 'resubmit' || keys.has(column))
        next[column] = access;
    for (const key of added) next[key] ??= 'read';
    fields[field] = next as FieldPermissions['fields'][string];
  }
  return { ...permissions, fields };
}

/** How many fields a column can fill and how many it hides. */
export function columnCounts(
  permissions: FieldPermissions | undefined,
  column: string,
): { fill: number; hidden: number } {
  let fill = 0;
  let hidden = 0;
  for (const columns of Object.values(permissions?.fields ?? {})) {
    const access = (columns as Record<string, string | undefined>)[column];
    if (access === 'edit' || access === 'req') fill += 1;
    else if (access === undefined || access === 'hide') hidden += 1;
  }
  return { fill, hidden };
}

/** The node a problem is about: the deepest node whose pointer its path starts with, or the node its params name. */
export function problemNodeKey(
  flow: Flow | undefined,
  problem: ApprovalProblem,
): string | undefined {
  if (problem.file === NOTIFICATIONS_FILE) return undefined;
  const named = problem.params?.['node'] ?? problem.params?.['key'];
  if (typeof named === 'string') return named;
  if (!flow || problem.file !== FLOW_FILE || !problem.path) return undefined;
  let found: PlacedNode | undefined;
  for (const placed of placedNodes(flow.nodes))
    if (
      (problem.path === placed.pointer ||
        problem.path.startsWith(`${placed.pointer}/`)) &&
      (!found || placed.pointer.length > found.pointer.length)
    )
      found = placed;
  if (found) return found.node.key;
  return problem.path.startsWith('/start') ? 'start' : undefined;
}

// ---------------------------------------------------------------------------------------------------------------------
// Conditions (architecture.md 3.3): the simple editor writes `field op value` joined by `and` or `or`; any other
// expression stays in the advanced editor as text.

export const CONDITION_OPERATORS = [
  '==',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
  'in',
  'not in',
  'hasAny',
  'hasAll',
  'not hasAny',
] as const;
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

export interface ConditionRow {
  readonly field: string;
  readonly op: ConditionOperator;
  /** As typed: a number, `true`/`false`, or text; `in` takes a comma-separated list. */
  readonly value: string;
}

export interface SimpleCondition {
  readonly logic: 'and' | 'or';
  readonly rows: readonly ConditionRow[];
}

function literalText(node: ExpressionNode): string | undefined {
  if (node.kind === 'literal')
    return node.value === null ? 'null' : String(node.value);
  if (node.kind === 'list') {
    const items = node.items.map(literalText);
    return items.every((item) => item !== undefined)
      ? items.join(', ')
      : undefined;
  }
  return undefined;
}

function rowOf(node: ExpressionNode): ConditionRow | undefined {
  if (node.kind === 'unary') {
    const row = node.op === 'not' ? rowOf(node.operand) : undefined;
    return row?.op === 'hasAny' ? { ...row, op: 'not hasAny' } : undefined;
  }
  if (node.kind !== 'binary') return undefined;
  if (!(CONDITION_OPERATORS as readonly string[]).includes(node.op))
    return undefined;
  if (
    node.left.kind !== 'field' ||
    node.left.scope === 'applicant' ||
    (node.left.scope === 'steps' &&
      node.left.name !== 'outcome' &&
      !node.left.name.startsWith('values.'))
  )
    return undefined;
  const value = literalText(node.right);
  if (value === undefined) return undefined;
  return {
    field:
      node.left.scope === 'steps'
        ? `steps.${node.left.step}.${node.left.name}`
        : node.left.name,
    op: node.op as ConditionOperator,
    value,
  };
}

/** The rows of an expression the simple editor can show, or undefined for the advanced editor. */
export function simpleCondition(source: string): SimpleCondition | undefined {
  if (source.trim() === 'true') return { logic: 'and', rows: [] };
  let tree: ExpressionNode;
  try {
    tree = parseExpression(source);
  } catch {
    return undefined;
  }
  const single = rowOf(tree);
  if (single) return { logic: 'and', rows: [single] };
  if (tree.kind !== 'binary' || (tree.op !== 'and' && tree.op !== 'or'))
    return undefined;
  const logic = tree.op;
  const rows: ConditionRow[] = [];
  const collect = (node: ExpressionNode): boolean => {
    if (node.kind === 'binary' && node.op === logic)
      return collect(node.left) && collect(node.right);
    const row = rowOf(node);
    if (!row) return false;
    rows.push(row);
    return true;
  };
  return collect(tree) ? { logic, rows } : undefined;
}

function literalSource(text: string, asText = false): string {
  const value = text.trim();
  if (asText && value !== 'null') return JSON.stringify(value);
  if (value === 'true' || value === 'false' || value === 'null') return value;
  if (value !== '' && Number.isFinite(Number(value))) return value;
  return JSON.stringify(value);
}

function valueSource(row: ConditionRow, asText: boolean): string {
  if (['in', 'not in', 'hasAny', 'hasAll', 'not hasAny'].includes(row.op))
    return `[${row.value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => literalSource(item, asText))
      .join(', ')}]`;
  return literalSource(row.value, asText);
}

/**
 * The expression of the rows. What `isText` says of a row's field keeps its value as text, so that `123` compared with a
 * contract number does not become a number; without it, a value that looks like a number or a boolean is one.
 */
export function conditionSource(
  condition: SimpleCondition,
  isText: (field: string) => boolean = () => false,
): string {
  const rows = condition.rows.filter((row) => row.field);
  if (rows.length === 0) return 'true';
  return rows
    .map((row) => {
      const field = row.field.startsWith('steps.')
        ? row.field
        : 'values.' + row.field;
      const value = valueSource(row, isText(row.field));
      return row.op === 'not hasAny'
        ? `not (${field} hasAny ${value})`
        : `${field} ${row.op} ${value}`;
    })
    .join(` ${condition.logic} `);
}

export type { Literal };

/** The form fields the branch conditions read, which a simulated submission asks for (ui.md 5.14). */
export function conditionFields(flow: Flow): string[] {
  const fields = new Set<string>();
  for (const { node } of placedNodes(flow.nodes))
    for (const { when } of node.type === 'branch'
      ? (node.branches ?? [])
      : containerBranches(node))
      if (when)
        try {
          for (const ref of referencedFields(parseExpression(when)))
            if (ref.scope === 'values') fields.add(ref.name);
        } catch {
          // An expression that does not parse is the check's problem; it reads no field here.
        }
  return [...fields];
}
