/**
 * How a step reads on the flow diagram, in its details and in the designer (ui.md 5.5, 5.10): who takes part, how
 * several decide and what the step allows. Shared by the community version page and the Pro designer, with the texts
 * under `admin.flowView`.
 */
import {
  isSequential,
  settlementMode,
} from '../../shared/definition/approval-mode.js';
import type {
  ApproveNode,
  HandleNode,
  FieldPermissions,
  Flow,
  FlowNode,
} from '../../shared/definition/types.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import {
  scopeValues,
  userConditions as expandConditions,
  type UserScopeCondition,
} from '../../shared/user-scope.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import type { ApprovalUserRef } from '../../shared/views.js';
import type { Translate } from './i18n.js';
import type { PackageText } from './package-text.js';
import type { FlowDescriber } from '../extensions/slots.js';

/** Look up a shared `admin.flowView` key in this plugin's namespace even when called with Pro's `t`. */
const tr = (
  t: Translate,
  key: string,
  options?: Record<string, unknown>,
): string => t(key, { ...options, ns: PACKAGE_NAME });

export function userConditions(
  entries: readonly UserScopeCondition[],
  userIds: readonly string[],
  scope?: readonly UserScopeCondition[],
): UserScopeCondition[] {
  return expandConditions(
    entries,
    userIds,
    scope,
    (type) => type === 'envScope',
  );
}

export const nodeUsers = (
  env: ApprovalEnvView | undefined,
  key: string,
): readonly ApprovalUserRef[] => env?.nodes[key]?.['users'] ?? [];

export const startUsers = (
  env: ApprovalEnvView | undefined,
): readonly ApprovalUserRef[] => env?.start?.['users'] ?? [];

/**
 * A node's name in the interface's language: a locale key (`node.<key>`) reads from the package's locale files; an
 * unnamed node takes `node.<key>` when the package has that text, else its type's name.
 */
export function nodeName(
  t: Translate,
  node: FlowNode,
  text: PackageText,
): string {
  if (node.name) return text(node.name);
  const key = `node.${node.key}`;
  const named = text(key);
  return named !== key ? named : tr(t, `admin.flowView.nodeTypes.${node.type}`);
}

export function scopeSummary(
  t: Translate,
  env: ApprovalEnvView | undefined,
  key: string,
  roleTitle: (role: string) => string,
  entries?: readonly UserScopeCondition[],
  describers: readonly FlowDescriber[] = [],
): string {
  const named = key === 'start' ? startUsers(env) : nodeUsers(env, key);
  const scope = entries
    ? userConditions(
        entries,
        named.map((p) => p.id),
        env?.scopes?.[key],
      )
    : (env?.scopes?.[key] ?? []);
  return (
    [
      ...scopeValues(scope, 'role').map(roleTitle),
      ...scopeValues(scope, 'users').map(
        (id) =>
          named.find((p) => p.id === id)?.nickname ??
          env?.scopePeople?.find((person) => person.id === id)?.nickname ??
          id,
      ),
      ...scope
        .filter((entry) => !['users', 'role'].includes(entry.type))
        .map((entry) => {
          if (entry.type === 'applicant')
            return tr(t, 'admin.flowView.people.applicant');
          for (const describer of describers) {
            const label = describer.scopeLabel?.(entry.type, entry.params);
            if (label !== undefined) return label;
          }
          return entry.type;
        }),
    ].join(tr(t, 'admin.flowView.people.separator')) ||
    tr(t, 'admin.flowView.people.missing')
  );
}

/** Counts configured roles and explicitly selected users independently of role membership. */
export function recipientSummary(
  t: Translate,
  roles: readonly string[],
  people: readonly ApprovalUserRef[],
  relative?: 'applicant',
): string {
  const roleCount = new Set(roles.filter(Boolean)).size;
  const userCount = new Set(people.map((person) => person.id)).size;
  return (
    [
      roleCount
        ? tr(t, 'admin.flowView.people.rolesCount', { count: roleCount })
        : undefined,
      userCount
        ? tr(t, 'admin.flowView.people.usersCount', { count: userCount })
        : undefined,
      relative ? tr(t, `admin.flowView.people.${relative}`) : undefined,
    ]
      .filter(Boolean)
      .join(tr(t, 'admin.flowView.people.separator')) ||
    tr(t, 'admin.flowView.people.missing')
  );
}

/** «Zhang Wei, Li Na and 1 more», `total` counting people beyond those listed. */
export function peopleNames(
  t: Translate,
  people: readonly ApprovalUserRef[],
  total: number = people.length,
  shown = 3,
): string {
  const names = people
    .slice(0, shown)
    .map((person) => person.nickname)
    .join(tr(t, 'admin.flowView.people.separator'));
  const more = total - Math.min(people.length, shown);
  return more > 0
    ? tr(t, 'admin.flowView.people.andMore', { names, count: more })
    : names;
}

/** How several people decide: an extension's wording for a completion policy it provides, else the plugin's. */
export function settlementLabel(
  t: Translate,
  node: ApproveNode | HandleNode,
  describers: readonly FlowDescriber[] = [],
): string {
  for (const describer of describers) {
    const label = describer.settlement?.(node);
    if (label !== undefined) return label;
  }
  return tr(
    t,
    `admin.flowView.modes.${isSequential(node) ? 'seq' : settlementMode(node)}`,
  );
}

/** Who handles a node: a role, the people chosen, how several decide. */
export function assigneeSummary(
  t: Translate,
  node: FlowNode,
  env: ApprovalEnvView | undefined,
  roleTitle: (key: string) => string,
  describers: readonly FlowDescriber[] = [],
): string {
  if (node.type === 'branch') return '';
  if (node.type === 'cc')
    return scopeSummary(t, env, node.key, roleTitle, node.to, describers);
  if (!node.assignee) return '';
  if (Array.isArray(node.assignee))
    return scopeSummary(t, env, node.key, roleTitle, node.assignee, describers);
  if (node.assignee.type === 'role')
    return scopeValues([node.assignee], 'role')
      .map((role) =>
        tr(t, 'admin.flowView.people.role', { role: roleTitle(role) }),
      )
      .join(tr(t, 'admin.flowView.people.separator'));
  if (node.assignee.type !== 'env')
    return scopeSummary(
      t,
      env,
      node.key,
      roleTitle,
      [node.assignee],
      describers,
    );
  const people = nodeUsers(env, node.key);
  if (people.length === 0) return tr(t, 'admin.flowView.people.missing');
  const specific = tr(t, 'admin.flowView.people.specific', {
    names: peopleNames(t, people),
  });
  return people.length > 1
    ? [specific, settlementLabel(t, node, describers)].join(
        tr(t, 'admin.flowView.people.separator'),
      )
    : specific;
}

/** What a step allows beyond approving or completing it, as its card and its details list them. */
export function actionTags(
  t: Translate,
  node: FlowNode,
  flow: Flow,
  describers: readonly FlowDescriber[] = [],
): string[] {
  if (node.type === 'branch' || node.type === 'cc') return [];
  return [
    ...(node.actions?.return !== false
      ? [tr(t, 'admin.flowView.tags.return')]
      : []),
    ...describers.flatMap((describer) => describer.tags?.(node, flow) ?? []),
  ];
}

/** The tags on a card: how several decide, when not any one of them, and what the node allows. */
export function nodeTags(
  t: Translate,
  node: FlowNode,
  flow: Flow,
  describers: readonly FlowDescriber[] = [],
): string[] {
  if (node.type === 'branch' || node.type === 'cc') return [];
  return [
    ...(settlementMode(node) !== 'any'
      ? [settlementLabel(t, node, describers)]
      : []),
    ...actionTags(t, node, flow, describers),
  ];
}

/** How many fields a step can fill, only read and does not see. */
export function stepCounts(
  permissions: FieldPermissions | undefined,
  column: string,
): { fill: number; read: number; hidden: number } {
  let fill = 0;
  let read = 0;
  let hidden = 0;
  for (const columns of Object.values(permissions?.fields ?? {})) {
    const access = (columns as Record<string, string | undefined>)[column];
    if (access === 'edit' || access === 'req') fill += 1;
    else if (access === 'read') read += 1;
    else hidden += 1;
  }
  return { fill, read, hidden };
}

/** The step with `key` anywhere in the flow, inside branches too. */
export function findFlowNode(
  nodes: readonly FlowNode[],
  key: string,
): FlowNode | undefined {
  for (const node of nodes) {
    if (node.key === key) return node;
    if (node.type === 'branch')
      for (const branch of node.branches ?? []) {
        const found = findFlowNode(branch.nodes, key);
        if (found) return found;
      }
  }
  return undefined;
}

function readPermissions(
  text: string | undefined,
): FieldPermissions | undefined {
  if (!text) return undefined;
  try {
    const value = JSON.parse(text) as FieldPermissions | null;
    return value && typeof value.fields === 'object' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function versionPermissions(
  files: Readonly<Record<string, string>>,
): FieldPermissions | undefined {
  return readPermissions(files['permissions.json']);
}
