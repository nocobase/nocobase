import { isDeepStrictEqual } from 'node:util';
import {
  AuthorizationDeniedError,
  type AuthorizationContext,
  type AuthorizationPolicy,
  type PermissionGrant,
} from '@nocobase/authorization/core';
import type { AppAuthorization } from './authorization.js';

function refuse(): never {
  throw new AuthorizationDeniedError({
    effect: 'deny',
    reasons: [
      {
        code: 'GRANT_LIMIT',
        message: 'The role exceeds the permissions you can grant.',
      },
    ],
  });
}

function subset(requested: unknown, held: unknown): boolean {
  return (
    isDeepStrictEqual(requested, held) ||
    (Array.isArray(requested) &&
      Array.isArray(held) &&
      requested.every((value) =>
        held.some((item) => isDeepStrictEqual(item, value)),
      ))
  );
}

function narrower(value: unknown, limit: unknown): boolean {
  if (isDeepStrictEqual(value, limit) || value === '' || value === null)
    return true;
  if (limit === 'allRecords') return true;
  if (!limit || typeof limit !== 'object') return false;
  if (Reflect.get(limit, 'type') === 'all') return true;
  return (
    !!value &&
    typeof value === 'object' &&
    Reflect.get(value, 'type') === 'records' &&
    Reflect.get(limit, 'type') === 'records' &&
    subset(Reflect.get(value, 'ids'), Reflect.get(limit, 'ids'))
  );
}

// Only accept reductions we can prove. In particular, dropping a field limit can widen access.
function within(
  policy: AuthorizationPolicy | undefined,
  held: AuthorizationPolicy | undefined,
): boolean {
  if (isDeepStrictEqual(policy, held)) return true;
  if (!policy || !held || policy.type !== held.type) return false;
  if (policy.type === 'database') {
    const { fields, recordAccess, ...other } = policy;
    const { fields: allowed, recordAccess: access, ...rest } = held;
    return (
      isDeepStrictEqual(other, rest) &&
      (allowed === '*' || subset(fields, allowed)) &&
      subset(recordAccess ?? [], access ?? [])
    );
  }
  if (policy.type !== 'composite') return false;
  const { scopes, ...other } = policy;
  const { scopes: limits, ...rest } = held;
  return (
    isDeepStrictEqual(other, rest) &&
    !!scopes &&
    typeof scopes === 'object' &&
    !!limits &&
    typeof limits === 'object' &&
    Object.keys(scopes).every(
      (key) =>
        Object.hasOwn(limits, key) &&
        narrower(Reflect.get(scopes, key), Reflect.get(limits, key)),
    )
  );
}

export async function checkDelegation(
  host: AppAuthorization,
  context: AuthorizationContext,
  grants: readonly PermissionGrant[],
  previous: readonly PermissionGrant[] = [],
  unrestricted = false,
): Promise<void> {
  if (!unrestricted && !grants.length) return;
  const { identity } = context;
  if (!identity.keyScope && (await context.snapshot()).unrestricted) return;
  if (unrestricted) refuse();
  const sets = await host.permissionSets.getEffective(identity);
  const held = sets.flatMap((set) => set.grants);
  const root = sets.some(
    (set) => host.permissionSets.protection(set.key)?.unrestricted,
  );
  const constraints = host.constraints.for(identity);
  for (const { resource, actions } of grants) {
    for (const { action, policy } of actions) {
      const covered = (list: readonly PermissionGrant[]) =>
        list.some(
          (grant) =>
            grant.resource.type === resource.type &&
            grant.resource.id === resource.id &&
            grant.actions.some(
              (entry) =>
                entry.action === action && within(policy, entry.policy),
            ),
        );
      if (covered(previous)) continue;
      if (!root && !covered(held)) refuse();
      const key = identity.keyScope;
      const definition =
        resource.type === 'resource'
          ? host.resources.get(resource.id)
          : undefined;
      if ((definition || key) && !(await context.can({ resource, action })))
        refuse();
      if (key) {
        // Require an explicit credential grant so a legacy alias cannot lose its record limits.
        if (
          !key.allows(resource, action) ||
          [
            resource.id,
            ...(definition?.legacyAliases ?? []).map((alias) => alias.id),
          ].some((id) => key.objects(id) !== 'all')
        )
          refuse();
        const limit = key.policy?.(resource, action);
        if (limit && !within(policy, limit)) refuse();
      }
      const scopes =
        resource.type === 'resource'
          ? host.resources.getAction(resource.id, action)?.dataScopes
          : resource.type === 'composite'
            ? host.compositeResources.getAction(resource.id, action)?.dataScopes
            : undefined;
      for (const scopeKey of [
        undefined,
        ...(scopes ?? []).map((scope) => scope.key),
      ]) {
        const rules = await constraints.resolve({
          ...identity,
          resource,
          action,
          ...(scopeKey ? { scopeKey } : {}),
        });
        for (const rule of rules) {
          if (rule.effect !== 'restrict' || rule.selection.type === 'all')
            continue;
          const values = policy?.scopes;
          if (
            !scopeKey ||
            !values ||
            typeof values !== 'object' ||
            !narrower(Reflect.get(values, scopeKey), rule.selection)
          )
            refuse();
        }
      }
    }
  }
}
