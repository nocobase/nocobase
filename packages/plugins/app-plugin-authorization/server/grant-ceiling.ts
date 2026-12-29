import { isDeepStrictEqual } from 'node:util';
import {
  AuthorizationDeniedError,
  parseRecordSelection,
  type AuthorizationContext,
  type AuthorizationPolicy,
  type CompositeResourceAction,
  type PermissionGrant,
  type RecordSelection,
  type ResourceRef,
} from '@nocobase/authorization/core';
import type { AppAuthorization } from './authorization.js';
import type { DatabaseRecordAccess } from './database/model.js';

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

const NOTHING: RecordSelection = { type: 'records', ids: [] };

/** One form for every way a data scope names records; a value that does not parse reaches nothing. */
function selectionOf(value: unknown): RecordSelection {
  if (typeof value === 'string')
    return value ? { type: 'recordAccess', key: value } : NOTHING;
  try {
    return parseRecordSelection(value);
  } catch {
    return NOTHING;
  }
}

function narrower(value: RecordSelection, limit: RecordSelection): boolean {
  if (limit.type === 'all') return true;
  if (limit.type === 'recordAccess' && limit.key === 'allRecords') return true;
  if (value.type === 'records')
    return (
      !value.ids.length ||
      (limit.type === 'records' && subset(value.ids, limit.ids))
    );
  return isDeepStrictEqual(value, limit);
}

/** What a policy grants, with shorthand keys, declared defaults and selections spelled out. */
interface Reach {
  /** The policy's remaining settings, compared as they are. */
  readonly rest: Readonly<Record<string, unknown>>;
  readonly fields?: unknown;
  /** The records of a database policy: the union of these. */
  readonly records?: readonly RecordSelection[];
  /** The records of each data scope the policy sets. */
  readonly scopes?: Readonly<Record<string, RecordSelection>>;
}

function actionOf(
  host: AppAuthorization,
  resource: ResourceRef,
  action: string,
): CompositeResourceAction | undefined {
  if (resource.type === 'resource')
    return host.resources.getAction(resource.id, action);
  return resource.type === 'composite'
    ? host.compositeResources.getAction(resource.id, action)
    : undefined;
}

function reachOf(
  host: AppAuthorization,
  resource: ResourceRef,
  action: string,
  policy: AuthorizationPolicy | undefined,
): Reach {
  if (policy?.type === 'database') {
    const { fields, recordAccess, ...rest } = policy;
    return {
      rest,
      fields,
      records: ((recordAccess ?? []) as readonly DatabaseRecordAccess[]).map(
        (item) =>
          typeof item === 'string'
            ? { type: 'recordAccess', key: item }
            : { ...item, type: 'recordAccess' },
      ),
    };
  }
  const definition = actionOf(host, resource, action);
  if (!definition || (policy && policy.type !== 'composite'))
    return { rest: policy ?? {} };
  const { scopes, ...rest } = policy
    ? resource.type === 'resource'
      ? host.resources.normalizePolicy(resource.id, action, policy)
      : policy
    : { type: 'composite', scopes: {} };
  const set = { ...(scopes as Readonly<Record<string, unknown>> | undefined) };
  for (const { key, defaultValue } of definition.dataScopes ?? [])
    set[key] ??= defaultValue ?? '';
  return {
    rest,
    scopes: Object.fromEntries(
      Object.entries(set).map(([key, value]) => [key, selectionOf(value)]),
    ),
  };
}

// Only accept reductions we can prove. In particular, dropping a field limit can widen access.
function within(value: Reach, limit: Reach): boolean {
  if (isDeepStrictEqual(value, limit)) return true;
  const { scopes, records } = value;
  return (
    isDeepStrictEqual(value.rest, limit.rest) &&
    (limit.fields === '*' || subset(value.fields, limit.fields)) &&
    !scopes === !limit.scopes &&
    !records === !limit.records &&
    (records ?? []).every((item) =>
      limit.records!.some((held) => narrower(item, held)),
    ) &&
    Object.entries(scopes ?? {}).every(
      ([key, item]) =>
        Object.hasOwn(limit.scopes!, key) && narrower(item, limit.scopes![key]),
    )
  );
}

/** Every rule target the grant's records pass through, with the records it asks for there. */
function ruleTargets(
  host: AppAuthorization,
  resource: ResourceRef,
  action: string,
  reach: Reach,
): readonly {
  readonly resource: ResourceRef;
  readonly action: string;
  readonly scopeKey?: string;
  readonly records?: readonly RecordSelection[];
}[] {
  const { scopes = {} } = reach;
  return [
    { resource, action, records: reach.records },
    ...Object.entries(scopes).map(([scopeKey, item]) => ({
      resource,
      action,
      scopeKey,
      records: [item],
    })),
    ...(actionOf(host, resource, action)?.grants ?? []).flatMap((grant) =>
      grant.actions
        // Rules select existing records, so none applies to a create.
        .filter((entry) => entry.action !== 'create')
        .map((entry) => ({
          resource: grant.resource,
          action: entry.action,
          records:
            entry.scopeKey === undefined
              ? reachOf(host, grant.resource, entry.action, entry.policy)
                  .records
              : [scopes[entry.scopeKey]],
        })),
    ),
  ];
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
      const reach = reachOf(host, resource, action, policy);
      const covered = (list: readonly PermissionGrant[]) =>
        list.some(
          (grant) =>
            grant.resource.type === resource.type &&
            grant.resource.id === resource.id &&
            grant.actions.some(
              (entry) =>
                entry.action === action &&
                within(reach, reachOf(host, resource, action, entry.policy)),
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
        if (limit && !within(reach, reachOf(host, resource, action, limit)))
          refuse();
      }
      for (const { records, ...target } of ruleTargets(
        host,
        resource,
        action,
        reach,
      )) {
        const rules = await constraints.resolve({ ...identity, ...target });
        for (const { effect, selection } of rules)
          if (
            effect === 'restrict' &&
            selection.type !== 'all' &&
            !records?.every((item) => narrower(item, selection))
          )
            refuse();
      }
    }
  }
}
