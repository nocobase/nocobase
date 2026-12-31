import {
  applyEnv,
  peopleField,
  PEOPLE_FIELDS,
  scopeValues,
  userConditions,
  type ApproveNode,
  type HandleNode,
  type UserScopeCondition,
} from '../../shared/definition.js';
import { isEnvPlaceholder } from '../../shared/user-scope.js';
/**
 * The people of each step (ui.md 5.10): who starts the approval, who handles each node and who receives the CC, read
 * from flow.json (roles, the way, several people) and env.json (the specific people), and how they are written back.
 */
import {
  columnNodes,
  containerBranches,
  placedNodes,
  type Flow,
} from './flow-model.js';
import type { PluginNode } from '../../shared/definition/types.js';
import {
  isSequential,
  settlementMode,
  type ApprovalMode,
} from '../../shared/definition.js';
import type { Translate } from '../lib/i18n.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import type {
  ApprovalEnvView,
  EnvFieldsPatch,
  EnvPatch,
} from '../../shared/definition.js';
import type { ApprovalUserRef } from '../../shared/definition.js';
import { nodeName, nodeUsers, startUsers } from '../lib/flow-describe.js';
import type { ApprovalClientNodeType } from '../extensions/slots.js';
import type { PackageText } from '../lib/package-text.js';
import type { FlowRoleMembers as RoleMembers } from '../components/flow-diagram/flow-diagram.js';

export type PeopleState = 'set' | 'missing' | 'role' | 'roleEmpty';
export type Mode = ApprovalMode;

export interface PeopleStep {
  readonly key: string;
  /** A built-in step's type or a plugin's. */
  readonly type: string;
  readonly name: string;
  readonly branch?: string;
  /** The container step that holds it, and which of the container's children it is. */
  readonly container?: {
    readonly key: string;
    readonly type: string;
    readonly name: string;
    readonly config: unknown;
    readonly index: number;
  };
  /** Start and CC take roles and people together, any of which qualifies; a handling node takes one of them. */
  readonly anyOf: boolean;
  readonly allUsers?: boolean;
  readonly roles: readonly string[];
  /** flow.json names the env slot, so env.json's people count. */
  readonly users: boolean;
  /** The applicant handles this node or receives a copy. */
  readonly applicant: boolean;
  /** The people named are part of flow.json, which this environment does not change by replacing one. */
  readonly inline?: boolean;
  /** Those of `people` who fill the placeholder of a step that also has other conditions. */
  readonly filled?: readonly ApprovalUserRef[];
  /** A handling node's assignee. */
  readonly assignee?: 'role' | 'users' | 'scope' | 'applicant';
  readonly scope?: readonly UserScopeCondition[];
  readonly mode?: Mode;
  readonly sequential?: boolean;
  /** A handling node itself, for the settings an extension adds to it, such as its completion policy's. */
  readonly node?: ApproveNode | HandleNode;
  readonly people: readonly ApprovalUserRef[];
}

/** The branch each node belongs to, by node key, with the innermost branch's name for nested ones. */
export function branchNames(
  flow: Flow,
  text: PackageText,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const { node } of placedNodes(flow.nodes))
    if (node.type === 'branch')
      for (const branch of node.branches ?? [])
        for (const inner of placedNodes(branch.nodes))
          map.set(inner.node.key, text(branch.name));
  return map;
}

/**
 * Every step with people, the start first, in flow order. `nodeTypes` adds the plugin steps that take people, for the
 * lists of whom a step is for.
 */
export function peopleSteps(
  t: Translate,
  source: Flow,
  env: ApprovalEnvView | undefined,
  text: PackageText,
  nodeTypes: readonly ApprovalClientNodeType[] = [],
): PeopleStep[] {
  const flow = applyEnv(source, env);
  const branches = branchNames(flow, text);
  const initiators = flow.start?.allUsers ? [] : (flow.start?.initiators ?? []);
  const replaced = (key: string) => {
    const fields = key === 'start' ? env?.start : env?.nodes[key];
    return PEOPLE_FIELDS.some((field) => fields?.[field]?.length);
  };
  const scopeStep = (key: string, entries: readonly UserScopeCondition[]) => {
    const named = key === 'start' ? startUsers(env) : nodeUsers(env, key);
    const scope = userConditions(
      entries,
      named.map((p) => p.id),
    );
    const roles = scopeValues(scope, 'role');
    const people = scopeValues(scope, 'users').map(
      (id) =>
        named.find((p) => p.id === id) ??
        env?.scopePeople?.find((person) => person.id === id) ?? {
          id,
          nickname: id,
        },
    );
    return {
      scope,
      roles,
      people,
      users: people.length > 0,
      anyOf: true,
      ...(replaced(key)
        ? {}
        : entries.some((entry) => isEnvPlaceholder(entry.type))
          ? { filled: named }
          : { inline: true }),
    };
  };
  const start: PeopleStep = {
    key: 'start',
    type: 'start',
    ...(flow.start?.allUsers ? { allUsers: true } : {}),
    name:
      text(flow.start?.name) ||
      t('admin.flowView.diagram.applicant', { ns: PACKAGE_NAME }),
    anyOf: true,
    roles: scopeValues(initiators, 'role'),
    users: initiators.some((entry) => entry.type === 'env'),
    applicant: false,
    people: startUsers(env),
    ...(initiators.some((entry) => !['role', 'env'].includes(entry.type))
      ? scopeStep('start', initiators)
      : {}),
  };
  const placed = [...placedNodes(flow.nodes)];
  const containers = new Map(
    placed.flatMap(({ node }) => {
      const held = containerBranches(node);
      if (!held.length) return [];
      const container = node as unknown as PluginNode;
      const { key, type, config } = container;
      const name =
        text(container.name) ||
        nodeTypes.find((item) => item.type === type)?.name ||
        type;
      return held.map(
        ({ node: child, index }) =>
          [child.key, { key, type, name, config, index }] as const,
      );
    }),
  );
  const nodes = placed.flatMap(({ node }): PeopleStep[] => {
    if (node.type === 'branch') return [];
    const custom = node as unknown as PluginNode;
    const plugin = nodeTypes.find((type) => type.type === custom.type);
    const branch = branches.get(node.key);
    const container = containers.get(node.key);
    const common = {
      key: node.key,
      type: node.type,
      name: nodeName(t, node, text),
      ...(branch ? { branch } : {}),
      ...(container ? { container } : {}),
      people: nodeUsers(env, node.key),
    };
    if (!['approve', 'handle', 'cc'].includes(node.type)) {
      const entries = plugin?.people?.(custom.config);
      if (!entries) return [];
      const single = entries.length === 1 ? entries[0].type : 'mixed';
      return [
        {
          ...common,
          name: text(custom.name) || plugin!.name,
          anyOf: false,
          roles: scopeValues(entries, 'role'),
          users: single === 'env',
          applicant: single === 'applicant',
          assignee:
            single === 'env'
              ? 'users'
              : single === 'role' || single === 'applicant'
                ? single
                : 'scope',
          ...(['env', 'role', 'applicant'].includes(single)
            ? {}
            : scopeStep(node.key, entries)),
        },
      ];
    }
    if (node.type === 'cc')
      return [
        {
          ...common,
          anyOf: true,
          roles: scopeValues(node.to, 'role'),
          users: node.to.some((to) => to.type === 'env'),
          ...(node.to.some(
            (entry) => !['role', 'env', 'applicant'].includes(entry.type),
          )
            ? scopeStep(
                node.key,
                node.to.filter((entry) => entry.type !== 'applicant'),
              )
            : {}),
          applicant: node.to.some((to) => to.type === 'applicant'),
        },
      ];
    const entries = [node.assignee].flat();
    const entry = entries.length === 1 ? entries[0] : { type: 'mixed' };
    return [
      {
        ...common,
        anyOf: false,
        roles: scopeValues(entries, 'role'),
        users: entry.type === 'env',
        applicant: entry.type === 'applicant',
        assignee:
          entry.type === 'env'
            ? 'users'
            : entry.type === 'role' || entry.type === 'applicant'
              ? entry.type
              : 'scope',
        mode: settlementMode(node),
        sequential: isSequential(node),
        node,
        ...(!['env', 'role', 'applicant'].includes(entry.type)
          ? scopeStep(node.key, entries)
          : {}),
      },
    ];
  });
  return [start, ...nodes];
}

/** Whether the step finds anyone, as far as the designer options tell. */
export function peopleState(
  step: PeopleStep,
  members: (role: string) => RoleMembers | undefined,
): PeopleState {
  if (step.allUsers || step.assignee === 'applicant') return 'set';
  if (
    step.scope?.some(
      (condition) => condition.type !== 'role' && condition.type !== 'users',
    )
  )
    return 'set';
  const people = step.users ? step.people.length : 0;
  const empty =
    step.roles.length > 0 &&
    step.roles.every((role) => members(role)?.total === 0);
  if (step.anyOf) {
    if (!step.roles.length && !people && !step.applicant) return 'missing';
    if (empty && !people && !step.applicant) return 'roleEmpty';
    return 'set';
  }
  if (step.assignee === 'users') return people ? 'set' : 'missing';
  if (step.assignee === 'role' && empty) return 'roleEmpty';
  return 'role';
}

/** The env.json change that gives the step these people. */
export function peoplePatch(
  key: string,
  people: readonly ApprovalUserRef[],
): EnvPatch {
  const users = people.length ? people.map((person) => person.id) : null;
  return key === 'start'
    ? { start: { users } }
    : { nodes: { [key]: { users } } };
}

/** The people of a step an environment can replace: not those only flow.json names. */
const replaceable = (step: PeopleStep): readonly ApprovalUserRef[] =>
  step.inline || !step.users ? [] : (step.filled ?? step.people);

/** Everyone a step names by person, each once, for the chooser's suggestions and the replacement. */
export function namedPeople(steps: readonly PeopleStep[]): ApprovalUserRef[] {
  const seen = new Map<string, ApprovalUserRef>();
  for (const step of steps)
    for (const person of replaceable(step))
      if (!seen.has(person.id)) seen.set(person.id, person);
  return [...seen.values()];
}

/** The steps that name the person specifically. */
export const stepsWith = (
  steps: readonly PeopleStep[],
  id: string,
): PeopleStep[] =>
  steps.filter((step) => replaceable(step).some((person) => person.id === id));

/** One env.json change that puts `to` where `from` is, keeping the order and naming nobody twice. */
export function replacePatch(
  steps: readonly PeopleStep[],
  from: string,
  to: ApprovalUserRef,
): EnvPatch {
  let start: EnvPatch['start'];
  const nodes: Record<string, EnvFieldsPatch> = {};
  for (const step of stepsWith(steps, from)) {
    const field = peopleField(step.type);
    if (step.scope && field && !step.filled) {
      const conditions: UserScopeCondition[] = step.scope.map((condition) =>
        condition.type === 'users'
          ? {
              ...condition,
              params: {
                ...(condition.params as object),
                userIds: [
                  ...new Set(
                    scopeValues([condition], 'users').map((id) =>
                      id === from ? to.id : id,
                    ),
                  ),
                ],
              },
            }
          : condition,
      );
      // A copy's conditions leave out the applicant, who stays a recipient.
      if (step.applicant) conditions.unshift({ type: 'applicant' });
      if (step.key === 'start') start = { [field]: conditions };
      else nodes[step.key] = { [field]: conditions };
      continue;
    }
    const ids: string[] = [];
    for (const person of replaceable(step)) {
      const id = person.id === from ? to.id : person.id;
      if (!ids.includes(id)) ids.push(id);
    }
    if (step.key === 'start') start = { users: ids };
    else nodes[step.key] = { users: ids };
  }
  return {
    ...(start ? { start } : {}),
    ...(Object.keys(nodes).length ? { nodes } : {}),
  };
}

export function assignmentFieldNames(
  scopeType: string,
  flow: Flow | undefined,
  env: ApprovalEnvView | undefined,
): ReadonlySet<string | undefined> {
  return new Set(
    (flow ? columnNodes(applyEnv(flow, env)) : []).flatMap((node) => {
      if (node.type === 'branch') return [];
      const entries = node.type === 'cc' ? node.to : [node.assignee].flat();
      return entries
        .filter((entry) => entry.type === scopeType)
        .map((entry) => (entry.params as { field?: string })?.field);
    }),
  );
}
