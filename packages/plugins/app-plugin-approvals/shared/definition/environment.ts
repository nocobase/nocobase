import {
  envOverride,
  LEGACY_ENV_SCOPE,
  peopleField,
  userConditions,
  type ApprovalScopes,
  type EnvFields,
  type PeopleField,
  type UserScopeCondition,
} from '../user-scope.js';
import { placedNodes } from './node-paths.js';
import type { Flow, FlowNode } from './types.js';

interface EnvValues {
  readonly start?: EnvFields;
  readonly nodes?: Readonly<Record<string, EnvFields>>;
}

/** Any shape whose people fields are conditions: stored values and the view of them alike. */
interface EnvOverrides {
  readonly start?: { readonly [K in PeopleField]?: unknown };
  readonly nodes?: Readonly<
    Record<string, { readonly [K in PeopleField]?: unknown }>
  >;
}

/** The default conditions of the start or of a node; empty for a step without people. */
export function defaultPeople(
  owner: Flow['start'] | FlowNode,
): readonly UserScopeCondition[] {
  if (!owner) return [];
  if (!('type' in owner))
    return Array.isArray(owner.initiators) ? owner.initiators : [];
  switch (owner.type) {
    case 'approve':
    case 'handle': {
      const { assignee } = owner as { assignee?: unknown };
      return [assignee].flat().filter(Boolean) as UserScopeCondition[];
    }
    case 'cc':
      return Array.isArray(owner.to) ? owner.to : [];
    default:
      return [];
  }
}

/**
 * The flow as it runs in this environment: the people an environment sets replace the defaults of flow.json at that
 * position, `allUsers` included. An `env` placeholder the environment does not replace stays as it is.
 */
export function applyEnv(flow: Flow, env: EnvOverrides | undefined): Flow {
  const start = envOverride(env?.start, 'start');
  const replaced = (node: FlowNode) =>
    envOverride(env?.nodes?.[node.key], node.type);
  if (!start && ![...placedNodes(flow.nodes)].some((p) => replaced(p.node)))
    return flow;
  const next = structuredClone(flow);
  if (start) {
    const rest = { ...next.start };
    delete rest.allUsers;
    next.start = { ...rest, initiators: [...start] };
  }
  for (const { node } of placedNodes(next.nodes)) {
    const people = replaced(node);
    const field = peopleField(node.type);
    if (people && field) Object.assign(node, { [field]: [...people] });
  }
  return next;
}

/**
 * Reads the retired `scopes` of an environment as people fields. Every condition of a position that used `envScope`
 * is part of the result, because its fixed conditions applied as well. The first of `flows` that uses the placeholder
 * decides; a scope nobody uses, and one behind `allUsers`, had no effect and is left out.
 */
export function modernEnv<T extends EnvValues & { scopes?: ApprovalScopes }>(
  env: T,
  ...flows: readonly (Flow | undefined)[]
): Omit<T, 'scopes'> {
  if (!env.scopes) return env;
  const { scopes, ...rest } = env;
  let start: EnvFields = { ...rest.start };
  const nodes: Record<string, EnvFields> = { ...rest.nodes };
  const uses = (entries: readonly UserScopeCondition[]) =>
    entries.some((entry) => entry.type === LEGACY_ENV_SCOPE);
  const convert = (
    fields: EnvFields,
    field: PeopleField,
    entries: readonly UserScopeCondition[],
    scope: readonly UserScopeCondition[],
  ): EnvFields => {
    if (fields[field]?.length) return fields;
    const { users = [], ...others } = fields;
    const named = entries.some((entry) => entry.type === 'env');
    return {
      ...others,
      ...(named || !users.length ? {} : { users }),
      [field]: entries.flatMap((entry) =>
        entry.type === LEGACY_ENV_SCOPE
          ? scope
          : userConditions([entry], users),
      ),
    };
  };
  for (const [key, scope] of Object.entries(scopes)) {
    if (!Array.isArray(scope) || !scope.length) continue;
    for (const flow of flows) {
      const owner =
        key === 'start'
          ? flow?.start
          : [...placedNodes(flow?.nodes ?? [])].find((p) => p.node.key === key)
              ?.node;
      const field = peopleField(
        owner && 'type' in owner ? owner.type : key === 'start' ? 'start' : '',
      );
      const entries = defaultPeople(owner);
      if (!field || !uses(entries)) continue;
      if (field === 'initiators') {
        if (!flow?.start?.allUsers)
          start = convert(start, field, entries, scope);
      } else nodes[key] = convert(nodes[key] ?? {}, field, entries, scope);
      break;
    }
  }
  return {
    ...rest,
    ...(Object.keys(start).length ? { start } : {}),
    ...(Object.keys(nodes).length ? { nodes } : {}),
  };
}
