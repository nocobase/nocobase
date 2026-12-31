/** Persisted wire format shared by the users plugin's client picker and server resolver. */
export interface UserScopeCondition {
  readonly type: string;
  readonly params?: unknown;
}

/** The shape of the retired top-level `scopes` of an environment: `start` or a node key to its conditions. */
export type ApprovalScopes = Readonly<
  Record<string, readonly UserScopeCondition[]>
>;

/** The retired placeholder of a step's own conditions. It reads as `env`; new definitions only use `env`. */
export const LEGACY_ENV_SCOPE = 'envScope';

/** Whether a condition stands for the people of the environment rather than naming anyone itself. */
export const isEnvPlaceholder = (type: string): boolean =>
  type === 'env' || type === LEGACY_ENV_SCOPE;

/**
 * The environment values of the start or of a node. `users` fills an `env` placeholder; `initiators` (the start),
 * `assignee` (approve and handle) and `to` (cc) replace every default condition of flow.json at that position.
 * Extensions may declare further lists of people.
 */
export interface EnvFields {
  readonly users?: readonly string[];
  readonly initiators?: readonly UserScopeCondition[];
  readonly assignee?: readonly UserScopeCondition[];
  readonly to?: readonly UserScopeCondition[];
  readonly [list: string]:
    readonly string[] | readonly UserScopeCondition[] | undefined;
}

export type PeopleField = 'initiators' | 'assignee' | 'to';
export const PEOPLE_FIELDS: readonly PeopleField[] = [
  'initiators',
  'assignee',
  'to',
];
export const isPeopleField = (name: string): name is PeopleField =>
  (PEOPLE_FIELDS as readonly string[]).includes(name);

/** The field that replaces the people of `start` or of a node type; undefined for a step without replaceable people. */
export function peopleField(owner: string): PeopleField | undefined {
  switch (owner) {
    case 'start':
      return 'initiators';
    case 'approve':
    case 'handle':
      return 'assignee';
    case 'cc':
      return 'to';
    default:
      return undefined;
  }
}

/** The conditions this environment puts in place of the defaults; undefined when it keeps the defaults. */
export function envOverride(
  fields: { readonly [K in PeopleField]?: unknown } | undefined,
  owner: string,
): readonly UserScopeCondition[] | undefined {
  const field = peopleField(owner);
  const value = field && fields?.[field];
  return Array.isArray(value) && value.length
    ? (value as readonly UserScopeCondition[])
    : undefined;
}

/** A list of user ids of an environment, such as `users`; empty when it is not set. */
export function envUsers(
  fields: EnvFields | undefined,
  list = 'users',
): readonly string[] {
  return (fields?.[list] ?? []) as readonly string[];
}

/** Built-in values for display and bulk replacement. Resolution belongs to the users plugin. */
export function scopeValues(
  conditions: readonly UserScopeCondition[],
  type: 'role' | 'users',
): string[] {
  const values = conditions.flatMap((condition) => {
    if (
      condition.type !== type ||
      !condition.params ||
      typeof condition.params !== 'object'
    )
      return [];
    const params = condition.params as Record<string, unknown>;
    const list = type === 'users' ? params.userIds : params.roles;
    return Array.isArray(list)
      ? list.filter((item): item is string => typeof item === 'string')
      : [];
  });
  return [...new Set(values)];
}

/** The application is the default role scope for flow authors. */
export function flowCondition(
  condition: UserScopeCondition,
): UserScopeCondition {
  if (
    condition.type !== 'role' ||
    !condition.params ||
    typeof condition.params !== 'object' ||
    Array.isArray(condition.params)
  )
    return condition;
  return { type: 'role', params: { scope: 'app', ...condition.params } };
}

export function roleCondition(roles: readonly string[]): UserScopeCondition {
  return { type: 'role', params: { roles } };
}

export interface ApprovalEnvList {
  /** `start`, `approve`, `handle` or, for its `users`, a plugin node type. */
  readonly owner: string;
  readonly name: string;
  /** Match paths relative to flow.settings for start, or to the node. */
  readonly requiredWhen: Readonly<Record<string, unknown>>;
}
/** The lists of people installed extensions add to the environment. */
export type EnvLists = readonly ApprovalEnvList[];

/** The conditions with the people of the environment, `userIds`, in place of its placeholders. */
export function userConditions(
  entries: readonly UserScopeCondition[],
  userIds: readonly string[],
): UserScopeCondition[] {
  return entries.flatMap((entry) => {
    if (isEnvPlaceholder(entry.type))
      return userIds.length ? [{ type: 'users', params: { userIds } }] : [];
    return [flowCondition(entry)];
  });
}
