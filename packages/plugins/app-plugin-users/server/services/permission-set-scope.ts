import type { PermissionSetsApi } from '@nocobase/app-plugin-authorization';
import {
  UserManagementError,
  UserRoleScopeError,
  type UserRoleScope,
  type UserRoleValue,
} from '../tokens.js';
import type { DatabaseConnection } from '@nocobase/db';
const USERS_I18N_NAMESPACE = '@nocobase/app-plugin-users';
/**
 * The role picker for the Permission Sets this application assigns directly.
 * A set that confers unrestricted access is shown but never assigned or
 * removed here.
 */
export function createApplicationUserRoleScope(
  permissionSets: PermissionSetsApi,
): UserRoleScope {
  const isUnrestricted = (key: string): boolean =>
    permissionSets.protection(key)?.unrestricted === true;
  const heldRoles = async (id: string, connection: DatabaseConnection) =>
    (
      await permissionSets.withTransaction(connection).getEffective({
        principal: { type: 'user', id },
      })
    ).map(({ key }) => key);

  async function assertTarget(
    userId: string,
    actorId: string,
    connection: DatabaseConnection,
  ) {
    if (actorId === userId) return;
    if (
      (await heldRoles(userId, connection)).some(isUnrestricted) &&
      !(await heldRoles(actorId, connection)).some(isUnrestricted)
    )
      throw new UserRoleScopeError(
        'PROTECTED_ACCOUNT',
        'Only unrestricted administrators can manage this account.',
        403,
      );
  }

  // Direct membership is proof of coverage even for grants with record or field restrictions.
  function assertChanges(
    current: readonly string[],
    requested: readonly string[],
    actorRoles?: readonly string[],
  ) {
    const before = new Set(current);
    const after = new Set(requested);
    const unrestricted =
      actorRoles === undefined || actorRoles.some(isUnrestricted);
    for (const key of new Set([...before, ...after])) {
      if (before.has(key) === after.has(key)) continue;
      if (isUnrestricted(key))
        throw new UserRoleScopeError(
          'PROTECTED_ROLE_ASSIGNMENT',
          `The ${key} role cannot be assigned or removed from User management`,
          409,
        );
      if (!unrestricted && !actorRoles.includes(key))
        throw new UserRoleScopeError(
          'ROLE_ASSIGNMENT_DENIED',
          'You may only assign or remove roles you hold.',
          403,
        );
    }
  }

  return {
    key: 'app',
    label: 'Roles',
    labelI18nKey: 'page.roles',
    labelI18nNs: USERS_I18N_NAMESPACE,
    selection: 'multiple',
    defaultValue: ['member'],
    hasAuthenticatedDefaultAccess: async () =>
      (await permissionSets.listAssignments()).some(
        (assignment) =>
          assignment.subject.type === 'authenticated' &&
          assignment.subject.id === '*',
      ),
    async options(connection) {
      const state = await directRoleState(permissionSets, connection);
      return state.permissionSets.map((permissionSet) => {
        const titleDescriptor =
          typeof permissionSet.title === 'object'
            ? permissionSet.title
            : undefined;
        return {
          value: permissionSet.key,
          label:
            (typeof permissionSet.title === 'string'
              ? permissionSet.title.trim()
              : permissionSet.title?.key) || permissionSet.key,
          ...(titleDescriptor
            ? {
                labelI18nKey: titleDescriptor.key,
                labelI18nNs: titleDescriptor.ns,
              }
            : {}),
          ...(isUnrestricted(permissionSet.key)
            ? {
                assignable: false,
                removable: false,
              }
            : {}),
        };
      });
    },
    async get(userId, connection) {
      const state = await directRoleState(permissionSets, connection);
      return rolesForUser(userId, state);
    },
    async getMany(userIds, connection) {
      const state = await directRoleState(permissionSets, connection);
      return Object.fromEntries(
        userIds.map((userId) => [userId, rolesForUser(userId, state)]),
      );
    },
    async findUserIds(role, connection) {
      const state = await directRoleState(permissionSets, connection, role);
      requireDirectRole(
        role,
        state.permissionSets.map(({ key }) => key),
      );
      const ids = state.assignments
        .filter(
          (assignment) =>
            assignment.permissionSet === role &&
            assignment.subject.type === 'user',
        )
        .map((assignment) => assignment.subject.id);
      const live = new Set<string>();
      for (let i = 0; i < ids.length; i += 500) {
        const rows = await connection.query
          .selectFrom('user')
          .select('id')
          .where('id', 'in', ids.slice(i, i + 500))
          .where('deletedAt', 'is', null)
          .execute();
        for (const row of rows) live.add(String(row.id));
      }
      return ids.filter((id) => live.has(id));
    },
    async assertCanAdminister(userId, actorId, action, connection) {
      if (
        action === 'assign-role' &&
        actorId === userId &&
        !(await heldRoles(actorId, connection)).some(isUnrestricted)
      )
        throw new UserRoleScopeError(
          'SELF_ROLE_CHANGE_DENIED',
          'You cannot change your own roles.',
          403,
        );
      return assertTarget(userId, actorId, connection);
    },
    async assertCanDisable(userId, connection, actorId) {
      if (actorId !== undefined)
        await assertTarget(userId, actorId, connection);
    },
    assertCanDelete: assertTarget,
    async assertCanInvite(value, actorId, connection) {
      const requested = multipleRoles(value);
      const state = await directRoleState(permissionSets, connection);
      const managed = state.permissionSets.map(({ key }) => key);
      for (const role of requested) requireDirectRole(role, managed);
      assertChanges([], requested, rolesForUser(actorId, state));
    },
    async replace(userId, value, connection, actorId) {
      const requested = multipleRoles(value);
      const state = await directRoleState(permissionSets, connection);
      const managed = state.permissionSets.map(({ key }) => key);
      for (const role of requested) requireDirectRole(role, managed);
      const actorRoles =
        actorId === undefined ? undefined : rolesForUser(actorId, state);
      if (actorId === userId && !actorRoles?.some(isUnrestricted))
        throw new UserRoleScopeError(
          'SELF_ROLE_CHANGE_DENIED',
          'You cannot change your own roles.',
          403,
        );
      assertChanges(rolesForUser(userId, state), requested, actorRoles);

      await permissionSets
        .withTransaction(connection)
        .replaceSubjectAssignments({
          subject: { type: 'user', id: userId },
          managedPermissionSets: managed,
          permissionSets: requested,
        });
    },
  };
}

function rolesForUser(
  userId: string,
  state: Awaited<ReturnType<typeof directRoleState>>,
): readonly string[] {
  const directKeys = new Set(state.permissionSets.map(({ key }) => key));
  return state.assignments
    .filter(
      (assignment) =>
        assignment.subject.type === 'user' &&
        assignment.subject.id === userId &&
        directKeys.has(assignment.permissionSet),
    )
    .map((assignment) => assignment.permissionSet);
}

async function directRoleState(
  permissionSets: PermissionSetsApi,
  connection?: DatabaseConnection,
  role?: string,
) {
  const scoped = connection
    ? permissionSets.withTransaction(connection)
    : permissionSets;
  const [sets, assignments] = await Promise.all([
    role === undefined
      ? scoped.list()
      : scoped.get(role).then((set) => (set ? [set] : [])),
    scoped.listAssignments(role),
  ]);
  const authenticatedDefaults = new Set(
    assignments
      .filter(
        (assignment) =>
          assignment.subject.type === 'authenticated' &&
          assignment.subject.id === '*',
      )
      .map((assignment) => assignment.permissionSet),
  );
  return {
    permissionSets: sets.filter(
      ({ key }) =>
        !authenticatedDefaults.has(key) &&
        (key === 'member' ||
          permissionSets.protection(key)?.unrestricted === true ||
          permissionSets.protection(key) === undefined),
    ),
    assignments,
  };
}

function requireDirectRole(role: string, available: readonly string[]): void {
  if (!available.includes(role)) {
    throw new UserManagementError(
      'INVALID_ROLE_SCOPE_VALUE',
      `Unknown application role: ${role}`,
    );
  }
}

function multipleRoles(value: UserRoleValue): readonly string[] {
  if (typeof value === 'string') {
    throw new UserManagementError(
      'INVALID_ROLE_SCOPE_VALUE',
      'The application role scope accepts a role list',
    );
  }
  return [...value];
}
