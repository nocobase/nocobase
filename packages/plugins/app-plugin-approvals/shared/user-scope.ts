/** Persisted wire format shared by the users plugin's client picker and server resolver. */
export interface UserScopeCondition {
  readonly type: string;
  readonly params?: unknown;
}

export type ApprovalScopes = Readonly<
  Record<string, readonly UserScopeCondition[]>
>;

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
export interface UsesScope {
  (type: string): boolean;
  readonly envLists?: readonly ApprovalEnvList[];
}

/** Expand only the environment slots referenced by this selection. */
export function userConditions(
  entries: readonly UserScopeCondition[],
  userIds: readonly string[],
  scope: readonly UserScopeCondition[] | undefined,
  usesScope: UsesScope,
): UserScopeCondition[] {
  return entries.flatMap((entry) => {
    if (usesScope(entry.type)) return scope ?? [];
    if (entry.type === 'env')
      return userIds.length ? [{ type: 'users', params: { userIds } }] : [];
    return [flowCondition(entry)];
  });
}
