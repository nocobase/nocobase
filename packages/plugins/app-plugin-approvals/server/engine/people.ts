import { scopeValues } from '../../shared/user-scope.js';
import {
  UserScopeError,
  type UserScopeCondition,
} from '@nocobase/app-plugin-users/server/tokens';
/**
 * The people directory assignee resolution depends on (`docs/approval/spec/architecture.md` section 3.4). The default
 * one reads role members from the authorization plugin and whether a person is active from the users collection.
 */
import type {
  DatabaseConnection,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';

import { USER_COLLECTION } from '../../shared/names.js';

export interface ApprovalPeopleDirectory {
  readonly scopes?: import('@nocobase/app-plugin-users/server/tokens').UserScopeService;
  resolveScope?: (
    conditions: readonly UserScopeCondition[],
    subjectId?: string,
    nodeKey?: string,
    connection?: DatabaseConnection,
  ) => Promise<readonly string[]>;
  usersInRole(
    role: string,
    connection?: DatabaseConnection,
  ): Promise<readonly string[]>;
  /** A disabled or deleted person takes part in nothing. */
  isActive(userId: string, connection?: DatabaseConnection): Promise<boolean>;
}

/** Keep every lookup on the caller's connection, including nested lookups by an assignee extension. */
export function peopleOnConnection(
  people: ApprovalPeopleDirectory,
  connection: DatabaseConnection,
): ApprovalPeopleDirectory {
  const { scopes } = people;
  return {
    usersInRole: (role) => people.usersInRole(role, connection),
    isActive: (id) => people.isActive(id, connection),
    ...(people.resolveScope
      ? {
          resolveScope: (conditions, subjectId, nodeKey) =>
            people.resolveScope!(conditions, subjectId, nodeKey, connection),
        }
      : {}),
    ...(scopes
      ? {
          scopes: {
            register: scopes.register.bind(scopes),
            has: scopes.has.bind(scopes),
            list: scopes.list.bind(scopes),
            validate: scopes.validate.bind(scopes),
            resolve: (conditions, options) =>
              scopes.resolve(conditions, { ...options, connection }),
            explain: (conditions, options) =>
              scopes.explain(conditions, { ...options, connection }),
          },
        }
      : {}),
  };
}

export function activePersonFilter(f: FilterBuilder): FilterNode {
  return f.and([
    f.date('disabledAt').empty(),
    f.date('deletedAt').empty(),
    f.string('kind').eq('person'),
  ]);
}

export interface DefaultPeopleOptions {
  readonly scopes?: import('@nocobase/app-plugin-users/server/tokens').UserScopeService;
  readonly resolveScope?: ApprovalPeopleDirectory['resolveScope'];
  readonly connection: () => DatabaseConnection;
  /** The user ids a role (a permission set) is assigned to; none when the application has no authorization. */
  readonly roleMembers?: (
    role: string,
    connection?: DatabaseConnection,
  ) => Promise<readonly string[]>;
}

export async function activeUserIds(
  ids: readonly string[],
  connection: DatabaseConnection,
): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await connection
    .repository<{ id: string | number }>(USER_COLLECTION)
    .findMany({
      select: (s) => s.fields('id'),
      filter: (filter) =>
        filter.and([
          filter.or(ids.map((id) => filter.string('id').eq(id))),
          activePersonFilter(filter),
        ]),
    });
  return new Set(rows.map((row) => String(row.id)));
}

export function createPeopleDirectory(
  options: DefaultPeopleOptions,
): ApprovalPeopleDirectory {
  return {
    ...(options.scopes ? { scopes: options.scopes } : {}),
    ...(options.resolveScope ? { resolveScope: options.resolveScope } : {}),
    async usersInRole(role, connection) {
      const members = [
        ...new Set(await (options.roleMembers?.(role, connection) ?? [])),
      ];
      const enabled = await activeUserIds(
        members,
        connection ?? options.connection(),
      );
      return members.filter((id) => enabled.has(id));
    },
    async isActive(userId, connection) {
      return (
        await activeUserIds([userId], connection ?? options.connection())
      ).has(userId);
    },
  };
}

/** The people of `ids` that are active, in order. */
export async function activePeople(
  directory: ApprovalPeopleDirectory,
  ids: readonly string[],
): Promise<string[]> {
  const result: string[] = [];
  for (const id of new Set(ids))
    if (await directory.isActive(id)) result.push(id);
  return result;
}

export async function resolveApprovalScope(
  directory: ApprovalPeopleDirectory,
  conditions: readonly UserScopeCondition[],
  subjectId?: string,
  nodeKey?: string,
): Promise<readonly string[]> {
  if (directory.resolveScope) {
    // Keep the users service's batched validation and ordering. A missing role
    // matches nobody, even when other roles in the same condition still exist.
    let pending = conditions;
    while (pending.length) {
      try {
        return await directory.resolveScope(pending, subjectId, nodeKey);
      } catch (error) {
        if (
          !(error instanceof UserScopeError) ||
          error.code !== 'USER_SCOPE_REFERENCE_NOT_FOUND' ||
          error.index === undefined
        )
          throw error;
        const entry = pending[error.index];
        const match = /^params\.roles\.(\d+)$/u.exec(error.field ?? '');
        if (entry?.type !== 'role' || !match) throw error;
        const params = entry.params as { roles: string[] };
        const missing = params.roles[Number(match[1])];
        if (!missing) throw error;
        const roles = params.roles.filter((role) => role !== missing);
        const next = pending.slice();
        if (roles.length)
          next[error.index] = { ...entry, params: { ...params, roles } };
        else next.splice(error.index, 1);
        pending = next;
      }
    }
    return [];
  }
  // Standalone engine hosts may supply only the original role directory.
  const ids = new Set<string>();
  for (const entry of conditions) {
    if (entry.type === 'role') {
      for (const role of scopeValues([entry], 'role'))
        for (const id of await directory.usersInRole(role)) ids.add(id);
    } else if (entry.type === 'users') {
      for (const id of await activePeople(
        directory,
        scopeValues([entry], 'users'),
      ))
        ids.add(id);
    } else
      throw new Error('The users plugin is required to resolve ' + entry.type);
  }
  return [...ids];
}
