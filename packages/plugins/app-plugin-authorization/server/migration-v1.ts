/**
 * Frozen wire formats for plugin-owned migrations. Never look up live resource definitions here.
 * Run with every replica stopped. See the upgrade notes in README.md.
 */
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

interface Operation {
  readonly type: string;
  readonly id: string;
  readonly action: string;
}
interface Mapping {
  readonly from: Operation;
  /** Old agent lists may identify a wildcard resource by its type. */
  readonly agentId?: string;
  /** Additional page targets are derived for roles only. */
  readonly to: readonly Operation[];
}
interface Removal extends Operation {
  readonly reason: 'page' | 'humanOnly';
}
export interface AuthorizationMigrationV1 {
  readonly name: string;
  /** A private settings collection with key (unique, 128 characters), value (JSON) and updatedAt. */
  readonly journal: string;
  readonly mappings: readonly Mapping[];
  /** Normalize legacy record grants before applying the frozen action map. Import digests describe requests, not effective scopes. */
  readonly prepareGrants?: (grants: Grant[], digest: boolean) => Grant[];
  /** Transform only role permission sets, excluding system keys and credential scopes. */
  readonly prepareRoleGrants?: (grants: Grant[]) => Grant[];
  /** Normalize historical rule slots independently of role and credential grants. */
  readonly prepareRule?: (rule: {
    resourceType: string;
    resourceId: string;
    actions: RuleEntry[];
  }) => { resourceType: string; resourceId: string; actions: RuleEntry[] };
  readonly humanOnly?: readonly Operation[];
  /**
   * Treat a `system-key-*` permission set as a system key's only when that key exists in `apiKeySystemKeys`, so a role
   * that merely has such a name (see `apiKeyPrefixExemptions`) keeps its grants, and nothing is a key without the API
   * keys plugin. Migrations written before this option keep the prefix rule they shipped with.
   */
  readonly exactSystemKeys?: boolean;
  readonly audit?: (event: {
    migration: string;
    table: string;
    keyId: string;
    removed: readonly Removal[];
  }) => void;
}

type Row = Record<string, unknown>;
type Action = { action: string; policy?: unknown };
type RuleEntry = Action & { scopeKey?: string };
type Grant = { resource: { type: string; id: string }; actions: Action[] };
type Permissions = { grants: Grant[]; objects?: Record<string, string[]> };
type Digest = { grants: string[]; objects: Record<string, string[]> };
const operationKey = ({ type, id, action }: Operation) =>
  JSON.stringify([type, id, action]);
const agentKey = ({ id, action }: Operation) => id + '/' + action;
const parse = <T>(value: unknown): T =>
  (typeof value === 'string' ? JSON.parse(value) : value) as T;
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');

function transformations(options: AuthorizationMigrationV1) {
  const mappings = new Map<string, readonly Operation[]>();
  const humanOnly = new Set(options.humanOnly?.map(operationKey));
  const allowed = (op: Operation) =>
    op.type !== 'page' && !humanOnly.has(operationKey(op));
  const agents = new Map<string, string[]>();
  for (const { from, to, agentId } of options.mappings) {
    const sourceKey = agentKey({ ...from, id: agentId ?? from.id });
    if (!to.length || mappings.has(operationKey(from)))
      throw new Error('Missing or duplicate authorization mapping');
    mappings.set(operationKey(from), to);
    const targets =
      from.type === 'page' ? [] : to.filter(allowed).map(agentKey);
    if (
      agents.has(sourceKey) &&
      !isDeepStrictEqual(agents.get(sourceKey), targets)
    )
      throw new Error('Ambiguous agent action mapping');
    agents.set(sourceKey, targets);
  }
  for (const op of options.humanOnly ?? []) agents.set(agentKey(op), []);
  function targets(op: Operation) {
    return mappings.get(operationKey(op)) ?? [op];
  }
  for (const mapping of options.mappings) {
    for (const target of mapping.to) {
      if (
        operationKey(mapping.from) !== operationKey(target) &&
        mappings.has(operationKey(target))
      )
        throw new Error(
          'Chained authorization mappings require separate migrations',
        );
    }
  }

  function permissions(
    input: Permissions,
    removed?: Removal[],
    digest = false,
  ): Permissions {
    if (options.prepareGrants)
      input = { ...input, grants: options.prepareGrants(input.grants, digest) };
    if (
      !input.grants.some((grant) =>
        grant.actions.some((entry) => {
          const source = { ...grant.resource, action: entry.action };
          return (
            mappings.has(operationKey(source)) || (removed && !allowed(source))
          );
        }),
      )
    )
      return input;
    const groups = new Map<string, Grant>();
    const objects = new Map<string, string[]>();
    const renamed = new Map<string, Set<string>>();
    for (const grant of input.grants) {
      for (const entry of grant.actions) {
        const source = { ...grant.resource, action: entry.action };
        // A page a key once held must never turn into an API operation.
        const next =
          removed && source.type === 'page' ? [source] : targets(source);
        for (const op of next) {
          if (removed && !allowed(op)) {
            if (
              op.type !== 'page' ||
              source.type === 'page' ||
              next.length === 1
            )
              removed.push({
                ...op,
                reason: op.type === 'page' ? 'page' : 'humanOnly',
              });
            continue;
          }
          const { type, id, action } = op;
          const key = JSON.stringify([type, id]);
          const group = groups.get(key) ?? {
            resource: { type, id },
            actions: [],
          };
          const value = type === 'page' ? { action } : { ...entry, action };
          if (
            !group.actions.some((previous) =>
              isDeepStrictEqual(previous, value),
            )
          )
            group.actions.push(value);
          groups.set(key, group);
          const ids = renamed.get(source.id) ?? new Set<string>();
          ids.add(id);
          renamed.set(source.id, ids);
        }
      }
    }
    for (const [source, ids] of Object.entries(input.objects ?? {})) {
      for (const id of renamed.get(source) ?? [source]) {
        const previous = objects.get(id);
        objects.set(
          id,
          previous ? previous.filter((item) => ids.includes(item)) : ids,
        );
      }
    }
    return {
      ...input,
      grants: [...groups.values()],
      ...(input.objects ? { objects: Object.fromEntries(objects) } : {}),
    };
  }

  function digest(value: string, removed: Removal[]) {
    const input = parse<Digest>(value);
    const grants = input.grants.map((item) => {
      const [type, id, action, policy] =
        parse<[string, string, string, unknown]>(item);
      return { resource: { type, id }, actions: [{ action, policy }] };
    });
    const next = permissions({ ...input, grants }, removed, true);
    const entries = next.grants.flatMap(({ resource, actions }) =>
      actions.map((entry) =>
        JSON.stringify([
          resource.type,
          resource.id,
          entry.action,
          entry.policy ?? null,
        ]),
      ),
    );
    return JSON.stringify({
      grants: [...new Set(entries)].sort(),
      objects: Object.fromEntries(
        Object.entries(next.objects ?? {}).sort(([a], [b]) =>
          a.localeCompare(b),
        ),
      ),
    });
  }

  function rule(row: Row) {
    let target: Operation | undefined;
    const original = {
      resourceType: String(row.resourceType),
      resourceId: String(row.resourceId),
      actions: parse<RuleEntry[]>(row.actions),
    };
    const rule = options.prepareRule?.(original) ?? original;
    const actions = rule.actions.flatMap((entry) => {
      const from = {
        type: rule.resourceType,
        id: rule.resourceId,
        action: entry.action,
      };
      const next = targets(from).filter((op) => op.type !== 'page');
      if (!next.length) throw new Error('A data rule requires an operation');
      return next.map((op) => {
        if (target && (target.type !== op.type || target.id !== op.id))
          throw new Error('Split the data rule before migrating its resource');
        target = op;
        return { ...entry, action: op.action };
      });
    });
    const unique = new Set(
      actions.map((entry) => JSON.stringify([entry.action, entry.scopeKey])),
    );
    if (unique.size !== actions.length)
      throw new Error('Resolve overlapping data rule actions before migration');
    return target
      ? { resourceType: target.type, resourceId: target.id, actions }
      : rule;
  }

  return (
    table: string,
    row: Row,
    removed: Removal[],
    systemKeys?: ReadonlySet<string>,
  ): Row => {
    switch (table) {
      case 'authorizationPermissionSets': {
        const key = String(row.key);
        const systemKey =
          key.startsWith('system-key-') &&
          (!systemKeys || systemKeys.has(key.slice('system-key-'.length)));
        const grants = parse<Grant[]>(row.grants);
        return {
          grants: permissions(
            {
              grants:
                !systemKey && options.prepareRoleGrants
                  ? options.prepareRoleGrants(grants)
                  : grants,
            },
            systemKey ? removed : undefined,
          ).grants,
        };
      }
      case 'apikey': {
        const patch: Row = {};
        const value = parse<(Permissions & { $v?: string }) | null>(
          row.permissions,
        );
        if (value?.$v === '2' && Array.isArray(value.grants)) {
          const next = permissions(value, removed);
          if (!isDeepStrictEqual(value, next))
            patch.permissions = JSON.stringify(next);
        }
        const metadata = parse<{ permissions?: Permissions } | null>(
          row.metadata,
        );
        if (
          metadata?.permissions &&
          Array.isArray(metadata.permissions.grants)
        ) {
          const next = permissions(metadata.permissions, removed);
          if (!isDeepStrictEqual(metadata.permissions, next))
            patch.metadata = JSON.stringify({ ...metadata, permissions: next });
        }
        return patch;
      }
      case 'apiKeySystemKeys':
        return typeof row.importRequest === 'string' &&
          row.importRequest !== 'held'
          ? { importRequest: digest(row.importRequest, removed) }
          : {};
      case 'agAgents':
        return {
          actions: [
            ...new Set(
              parse<string[]>(row.actions).flatMap(
                (key) => agents.get(key) ?? [key],
              ),
            ),
          ],
        };
      default:
        return rule(row);
    }
  };
}

const columns: Record<string, string[]> = {
  authorizationPermissionSets: ['key', 'grants'],
  apikey: ['permissions', 'metadata'],
  apiKeySystemKeys: ['keyId', 'importRequest'],
  authorizationDefaultAccessRules: ['resourceType', 'resourceId', 'actions'],
  authorizationSharingRules: ['resourceType', 'resourceId', 'actions'],
  authorizationRestrictionRules: ['resourceType', 'resourceId', 'actions'],
  agAgents: ['actions', 'revision'],
};
const primary = (table: string) =>
  table === 'apiKeySystemKeys' ? 'identityId' : 'id';
const json = (column: string) => column === 'grants' || column === 'actions';

async function write(
  { query }: MigrationContext,
  table: string,
  id: string,
  current: Row,
  patch: Row,
) {
  const values: Row = Object.fromEntries(
    Object.entries(patch).map(([key, value]) => [
      key,
      json(key) ? JSON.stringify(value) : value,
    ]),
  );
  if (table === 'authorizationPermissionSets') values.revision = randomUUID();
  if (table === 'agAgents') values.revision = Number(current.revision) + 1;
  await query
    .updateTable(table)
    .set({ ...values, updatedAt: new Date() })
    .where(primary(table), '=', id)
    .execute();
}

interface Change {
  table: string;
  id: string;
  before: Row;
  after: Row;
}

/** Keep the old values only for changed columns, in the same transaction as their replacement. */
export function defineAuthorizationMigrationV1(
  options: AuthorizationMigrationV1,
): MigrationDefinition {
  const transform = transformations(options);
  const prefix = 'authz-' + hash(options.name).slice(0, 32) + '-';
  const audit =
    options.audit ?? ((event) => console.info(JSON.stringify(event)));
  return defineMigration({
    name: options.name,
    async up(context) {
      const { builder, query } = context;
      // The identities of the system keys that exist, for `exactSystemKeys`: none without the API keys plugin.
      let systemKeys: Set<string> | undefined;
      if (options.exactSystemKeys) {
        systemKeys = new Set();
        if (await builder.hasCollection('apiKeySystemKeys')) {
          let after: string | undefined;
          for (;;) {
            const select = query
              .selectFrom('apiKeySystemKeys')
              .select(['identityId']);
            const rows = await (
              after === undefined
                ? select
                : select.where('identityId', '>', after)
            )
              .orderBy('identityId')
              .limit(500)
              .execute();
            if (!rows.length) break;
            for (const row of rows) systemKeys.add(String(row.identityId));
            after = String(rows.at(-1)!.identityId);
          }
        }
      }
      for (const [table, fields] of Object.entries(columns)) {
        if (!(await builder.hasCollection(table))) continue;
        const key = primary(table);
        let cursor: string | undefined;
        for (;;) {
          const select = query.selectFrom(table).select([key, ...fields]);
          const rows = await (
            cursor === undefined ? select : select.where(key, '>', cursor)
          )
            .orderBy(key)
            .limit(100)
            .execute();
          if (!rows.length) break;
          for (const row of rows) {
            const id = String(row[key]);
            cursor = id;
            const removed: Removal[] = [];
            const patch = transform(table, row, removed, systemKeys);
            const before: Row = {},
              after: Row = {};
            for (const [name, value] of Object.entries(patch)) {
              const old = json(name) ? parse(row[name]) : row[name];
              if (isDeepStrictEqual(old, value)) continue;
              before[name] = old;
              after[name] = value;
            }
            if (!Object.keys(after).length) continue;
            const change: Change = { table, id, before, after };
            await query
              .insertInto(options.journal)
              .values({
                key: prefix + hash(JSON.stringify([table, id])),
                value: JSON.stringify(change),
                updatedAt: new Date(),
              })
              .execute();
            await write(context, table, id, row, after);
            if (removed.length) {
              let keyId = typeof row.keyId === 'string' ? row.keyId : id;
              if (table === 'authorizationPermissionSets') {
                const identity = String(row.key).slice('system-key-'.length);
                const system = (await builder.hasCollection('apiKeySystemKeys'))
                  ? await query
                      .selectFrom('apiKeySystemKeys')
                      .select(['keyId'])
                      .where('identityId', '=', identity)
                      .executeTakeFirst()
                  : undefined;
                keyId = String(system?.keyId ?? row.key);
              }
              audit({ migration: options.name, table, keyId, removed });
            }
          }
        }
      }
    },
    async down(context) {
      const { query } = context;
      for (;;) {
        const rows = await query
          .selectFrom(options.journal)
          .select(['key', 'value'])
          .where('key', 'like', prefix + '%')
          .orderBy('key')
          .limit(100)
          .execute();
        if (!rows.length) break;
        for (const entry of rows) {
          const { table, id, before, after } = parse<Change>(entry.value);
          if (
            !Object.hasOwn(columns, table) ||
            entry.key !== prefix + hash(JSON.stringify([table, id])) ||
            Object.keys(before).some((name) => !columns[table].includes(name))
          )
            throw new Error('Invalid authorization journal entry');
          const row = await query
            .selectFrom(table)
            .select(columns[table])
            .where(primary(table), '=', id)
            .executeTakeFirst();
          if (
            !row ||
            Object.entries(after).some(
              ([name, value]) =>
                !isDeepStrictEqual(
                  json(name) ? parse(row[name]) : row[name],
                  value,
                ),
            )
          )
            throw new Error(
              'Authorization data changed after migration: ' + table + '/' + id,
            );
          await write(context, table, id, row, before);
          await query
            .deleteFrom(options.journal)
            .where('key', '=', entry.key)
            .execute();
        }
      }
    },
  });
}
