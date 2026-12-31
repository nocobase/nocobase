import type { I18nRuntime } from '@nocobase/i18n';
import type { UserPreferencesService } from '../preferences/service.js';
import type { InvitationWork } from '../invitations/lifecycle.js';
import { lockUserForAdministration } from '@nocobase/app-plugin-authentication';
import type {
  DatabaseConnection,
  DatabaseManager,
  RepositoryPolicy,
} from '@nocobase/db';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import type { PermissionSetsApi } from '@nocobase/authorization/permission-sets';
import type {
  AdministratedUser,
  UserAdministrationService,
} from '@nocobase/app-plugin-authentication';

import {
  createInvitationManager,
  type InvitationManager,
  type InvitationSite,
} from '../invitations/service.js';
import {
  unconfiguredMailer,
  type InvitationMailer,
} from '../invitations/mail.js';
import {
  UserManagementError,
  type CreateManagedUserInput,
  type ListManagedUsersInput,
  type ManagedUser,
  type UserAccountEvent,
  type UserAdministrationAction,
  type UserManagementOptions,
  type UserManagementService,
  type UserRoleScope,
  type UserRoleScopeRegistry,
  type UserRoleValue,
} from '../tokens.js';

export function createUserRoleScopeRegistry(): UserRoleScopeRegistry {
  const scopes = new Map<string, UserRoleScope>();
  return {
    register(scope) {
      if (scopes.has(scope.key)) {
        throw new Error(`User role scope already registered: ${scope.key}`);
      }
      scopes.set(scope.key, scope);
      return () => {
        if (scopes.get(scope.key) === scope) scopes.delete(scope.key);
      };
    },
    get: (key) => scopes.get(key),
    list: () => [...scopes.values()],
  };
}

export interface CreateUserManagementServiceOptions {
  readonly database: DatabaseManager;
  /** @internal Provider-owned tracking shared with transaction bindings. */
  readonly invitationWork?: InvitationWork;
  readonly connection?: DatabaseConnection;
  readonly users: UserAdministrationService;
  readonly roleScopes: UserRoleScopeRegistry;
  /**
   * Absent in an application assembled without authorization. When present,
   * disabling an account asks it whether that account is the last one able to
   * use a Permission Set the application must always keep in use.
   */
  readonly permissionSets?: PermissionSetsApi<DatabaseConnection>;
  readonly onRoleScopesChanged?: (userId: string) => void | Promise<void>;
  /** @internal Application-local account event publisher. */
  readonly publishUserAccountEvent?: (event: UserAccountEvent) => void;
  /** Sends invitation emails; without one, authorized inviters deliver links themselves. */
  readonly mailer?: InvitationMailer;
  /** Email requires publicOrigin. Private links can use the origin the caller passes. */
  readonly site?: InvitationSite;
  /** The application's languages, for an invitation's language; absent in an application assembled without i18n. */
  readonly i18n?: Pick<I18nRuntime, 'getLocales' | 'getDefaultLocale'>;
  /** Keeps the language an invited person accepted in as their new account's. */
  readonly preferences?: Pick<UserPreferencesService, 'set' | 'removeAll'>;
}

export function createUserManagementService(
  options: CreateUserManagementServiceOptions,
): UserManagementService {
  return new DefaultUserManagementService(options);
}

class DefaultUserManagementService implements UserManagementService {
  private readonly invitations: InvitationManager;

  withTargetPolicies(
    policies: readonly RepositoryPolicy[],
    viewPolicy?: () => Promise<RepositoryPolicy>,
    actorId?: string,
  ): UserManagementService {
    if (!policies?.length) throw new Error('Missing user target policy');
    return new DefaultUserManagementService(
      this.services,
      policies,
      viewPolicy,
      actorId,
    );
  }

  private async checkTarget(
    connection: DatabaseConnection,
    userId: string,
    creating = false,
  ): Promise<void> {
    const find = (policy: RepositoryPolicy) =>
      connection
        .repository<ManagedUser>('user')
        .withPolicy(policy)
        .findOne({
          select: (s) => s.fields('id'),
          filter: (f) =>
            f.and([
              f.string('id').eq(userId),
              f.string('kind').eq('person'),
              f.date('deletedAt').empty(),
            ]),
        });
    const restricted = this.targetPolicies.filter(
      ({ read }) => read !== true && (!read || read.scope !== true),
    );
    // Even unrestricted and internal calls must find a live person.
    if (!restricted.length)
      restricted.push({
        read: true,
        create: false,
        update: false,
        delete: false,
      });
    for (const policy of restricted) {
      if (await find(policy)) continue;
      // Only distinguish a denied write if the caller can see this account.
      if (
        creating ||
        (this.viewPolicy && (await find(await this.viewPolicy())))
      )
        throw new AuthorizationDeniedError({
          effect: 'deny',
          reasons: [
            {
              code: 'USER_ACTION_DENIED',
              message: 'You cannot perform this action on this account.',
            },
          ],
        });
      throw new UserManagementError('USER_NOT_FOUND', 'User not found.', 404);
    }
  }

  withConnection(connection: DatabaseConnection): UserManagementService {
    return new DefaultUserManagementService(
      {
        ...this.services,
        connection,
        users: this.services.users.withConnection(connection),
      },
      this.targetPolicies,
      this.viewPolicy,
      this.requestActorId,
    );
  }
  private connection(): DatabaseConnection {
    return this.services.connection ?? this.services.database.connection();
  }
  private transaction<T>(
    execute: (connection: DatabaseConnection) => Promise<T>,
  ): Promise<T> {
    return this.services.connection
      ? this.services.connection.transaction(execute)
      : this.services.database.transaction(execute);
  }

  constructor(
    private readonly services: CreateUserManagementServiceOptions,
    private readonly targetPolicies: readonly RepositoryPolicy[] = [],
    private readonly viewPolicy?: () => Promise<RepositoryPolicy>,
    private readonly requestActorId?: string,
  ) {
    this.invitations = createInvitationManager({
      database: services.database,
      users: services.users,
      requireScope: (key) => this.requireScope(key),
      validateRoleScopes: (roleScopes) =>
        this.validateCreateRoleScopes(roleScopes),
      mailer: services.mailer ?? unconfiguredMailer,
      site: services.site ?? { publicBasePath: '', appTitle: 'NocoBase' },
      ...(services.onRoleScopesChanged
        ? { onRoleScopesChanged: services.onRoleScopesChanged }
        : {}),
      ...(services.i18n ? { i18n: services.i18n } : {}),
      ...(services.preferences ? { preferences: services.preferences } : {}),
    });
  }

  invite: InvitationManager['invite'] = (input) =>
    this.services.invitationWork
      ? this.services.invitationWork.run(() => this.invitations.invite(input))
      : this.invitations.invite(input);
  listInvitations: InvitationManager['listInvitations'] = (input) =>
    this.invitations.listInvitations(input);
  getInvitation: InvitationManager['getInvitation'] = (id) =>
    this.invitations.getInvitation(id);
  resendInvitation: InvitationManager['resendInvitation'] = (id, input) =>
    this.services.invitationWork
      ? this.services.invitationWork.run(() =>
          this.invitations.resendInvitation(id, input),
        )
      : this.invitations.resendInvitation(id, input);
  revokeInvitation: InvitationManager['revokeInvitation'] = (id) =>
    this.invitations.revokeInvitation(id);
  lookupInvitation: InvitationManager['lookupInvitation'] = (token) =>
    this.invitations.lookupInvitation(token);
  acceptInvitation: InvitationManager['acceptInvitation'] = (
    input,
    authenticatedUserId,
  ) => this.invitations.acceptInvitation(input, authenticatedUserId);
  onInvitationAccepted: InvitationManager['onInvitationAccepted'] = (handler) =>
    this.invitations.onInvitationAccepted(handler);

  async get(userId: string, policy?: RepositoryPolicy): Promise<ManagedUser> {
    const user = await this.services.users.get(userId, policy, 'person');
    if (user?.kind !== 'person')
      throw new UserManagementError(
        'USER_NOT_FOUND',
        `Unknown user: ${userId}`,
        404,
      );
    return this.withRoleScopes(user, this.connection());
  }

  async options(): Promise<UserManagementOptions> {
    return {
      roleScopes: await Promise.all(
        this.services.roleScopes.list().map(async (scope) => ({
          key: scope.key,
          label: scope.label,
          ...(scope.labelI18nKey === undefined
            ? {}
            : { labelI18nKey: scope.labelI18nKey }),
          ...(scope.labelI18nNs === undefined
            ? {}
            : { labelI18nNs: scope.labelI18nNs }),
          selection: scope.selection,
          ...(scope.defaultValue === undefined
            ? {}
            : { defaultValue: scope.defaultValue }),
          requiredOnCreate: scope.requiredOnCreate ?? false,
          hasAuthenticatedDefaultAccess:
            typeof scope.hasAuthenticatedDefaultAccess === 'function'
              ? await scope.hasAuthenticatedDefaultAccess()
              : (scope.hasAuthenticatedDefaultAccess ?? false),
          options: await scope.options(),
        })),
      ),
      deletionEnabled: this.deletionEnabled(),
      ...(this.services.users.passwordPolicy
        ? { passwordPolicy: await this.services.users.passwordPolicy() }
        : {}),
    };
  }

  async list(input: ListManagedUsersInput = {}, policy?: RepositoryPolicy) {
    const connection = this.connection();
    let userIds: readonly string[] | undefined;
    if (input.roleScope || input.role) {
      if (!input.roleScope || !input.role) {
        throw new UserManagementError(
          'INVALID_ROLE_SCOPE_VALUE',
          'Role filtering requires both roleScope and role',
        );
      }
      const scope = this.requireScope(input.roleScope, 400);
      userIds = await scope.findUserIds(input.role, connection);
    }
    const page = await this.services.users.list(
      {
        page: input.page,
        pageSize: input.pageSize,
        search: input.search,
        sort: input.sort,
        order: input.order,
        status: input.status,
        userIds,
      },
      policy,
    );
    return {
      ...page,
      items: await this.withRoleScopesForUsers(page.items, connection),
    };
  }

  /**
   * Role scopes feed the user's permission snapshot, so its clients are told
   * once the change has committed, and not at all if it rolls back.
   */
  private afterRoleScopesCommit(
    connection: DatabaseConnection,
    userId: string,
  ): void {
    const changed = this.services.onRoleScopesChanged;
    if (changed) connection.afterCommit(() => changed(userId));
  }

  private afterAccountCommit(
    connection: DatabaseConnection,
    type: UserAccountEvent['type'],
    userId: string,
    actorId: string | undefined,
  ): void {
    const publish = this.services.publishUserAccountEvent;
    if (!publish) return;
    const event: UserAccountEvent = Object.freeze({
      type,
      userId,
      actorId: actorId ?? null,
      occurredAt: new Date().toISOString(),
    });
    connection.afterCommit(() => publish(event));
  }

  async create(
    input: CreateManagedUserInput,
    actorId = this.requestActorId,
  ): Promise<ManagedUser> {
    const submitted = input.roleScopes ?? {};
    this.validateCreateRoleScopes(submitted);
    const user = await this.transaction(async (connection) => {
      const users = this.services.users.withConnection(connection);
      const created = await users.create(input);
      // The create action has no record scope. Check the separate assignRole
      // policy against the new account before committing any requested roles.
      if (this.targetPolicies.length && Object.keys(submitted).length)
        await this.checkTarget(connection, created.id, true);
      for (const [key, value] of Object.entries(submitted)) {
        await this.requireScope(key, 400).replace(
          created.id,
          value,
          connection,
          actorId,
        );
      }
      if (Object.keys(submitted).length > 0) {
        this.afterRoleScopesCommit(connection, created.id);
      }
      return created;
    });
    return this.withRoleScopes(user, this.connection());
  }

  /** Asks every role scope whether `actorId` may do `action` to `userId`; nothing to ask without an actor. */
  async assertCanAdminister(
    userId: string,
    actorId: string | undefined,
    action: UserAdministrationAction,
    connection: DatabaseConnection = this.connection(),
  ): Promise<void> {
    if (actorId === undefined) return;
    for (const scope of this.services.roleScopes.list())
      await scope.assertCanAdminister?.(userId, actorId, action, connection);
  }

  async update(
    userId: string,
    input: Parameters<UserManagementService['update']>[1],
    actorId = this.requestActorId,
  ) {
    const { roleScopes, ...profile } = input;
    const hasProfile =
      roleScopes === undefined || Object.keys(profile).length > 0;
    const submitted = Object.entries(roleScopes ?? {});
    for (const [key, value] of submitted)
      this.validateRoleScopeValue(this.requireScope(key, 400), value);
    const user = await this.transaction(async (connection) => {
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      if (hasProfile)
        await this.assertCanAdminister(userId, actorId, 'update', connection);
      if (submitted.length > 0)
        await this.assertCanAdminister(
          userId,
          actorId,
          'assign-role',
          connection,
        );
      const users = this.services.users.withConnection(connection);
      const updated = hasProfile
        ? await users.update(userId, profile)
        : await users.get(userId, undefined, 'person');
      if (!updated)
        throw new UserManagementError(
          'USER_NOT_FOUND',
          `Unknown user: ${userId}`,
          404,
        );
      for (const [key, value] of submitted)
        await this.requireScope(key, 400).replace(
          userId,
          value,
          connection,
          actorId,
        );
      if (submitted.length > 0) this.afterRoleScopesCommit(connection, userId);
      return updated;
    });
    return this.withRoleScopes(user, this.connection());
  }

  async disable(
    userId: string,
    actorId = this.requestActorId,
  ): Promise<ManagedUser> {
    const user = await this.transaction(async (connection) => {
      // Do not reveal account protections outside the scope. Recheck after
      // taking the account lock, preserving the permission-set lock order.
      await this.checkTarget(connection, userId);
      await this.assertCanAdminister(userId, actorId, 'disable', connection);
      for (const scope of this.services.roleScopes.list()) {
        await scope.assertCanDisable?.(userId, connection, actorId);
      }
      // A disabled account can no longer act, so disabling it removes the
      // subject from every Permission Set as surely as revoking would.
      await this.services.permissionSets
        ?.withTransaction(connection)
        .assertSubjectRemovable({ type: 'user', id: userId });
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      const users = this.services.users.withConnection(connection);
      const previous = this.services.publishUserAccountEvent
        ? await users.get(userId, undefined, 'person')
        : undefined;
      const updated = await users.disable(userId, 'person');
      if (previous?.disabledAt === null && updated.disabledAt !== null)
        this.afterAccountCommit(connection, 'disabled', userId, actorId);
      return updated;
    });
    return this.withRoleScopes(user, this.connection());
  }

  /** A role scope must both vet and clean up a deleted user; without one, deletion is not configured. */
  private deletionEnabled(): boolean {
    return this.services.roleScopes
      .list()
      .some(
        (scope) =>
          typeof scope.assertCanDelete === 'function' &&
          typeof scope.onDelete === 'function',
      );
  }

  async remove(
    userId: string,
    actorId: string,
    locale?: string,
  ): Promise<void> {
    if (!this.deletionEnabled()) {
      await this.checkTarget(this.connection(), userId);
      throw new UserManagementError(
        'USER_DELETION_NOT_CONFIGURED',
        'User deletion is not configured for this application.',
        409,
      );
    }
    if (userId === actorId)
      throw new UserManagementError(
        'SELF_DELETE_NOT_ALLOWED',
        'You cannot delete your own account.',
        409,
      );
    await this.transaction(async (connection) => {
      // Do not reveal account protections outside the scope. Recheck after
      // taking the account lock, preserving the permission-set lock order.
      await this.checkTarget(connection, userId);
      for (const scope of this.services.roleScopes.list()) {
        await scope.assertCanDelete?.(userId, actorId, connection);
      }
      await this.services.permissionSets
        ?.withTransaction(connection)
        .assertSubjectRemovable({ type: 'user', id: userId });
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      const users = this.services.users.withConnection(connection);
      if (!(await users.get(userId, undefined, 'person')))
        throw new UserManagementError(
          'USER_NOT_FOUND',
          `Unknown user: ${userId}`,
          404,
        );
      for (const scope of this.services.roleScopes.list())
        await scope.onDelete?.(userId, connection);
      await users.remove(userId, actorId, locale);
      await this.services.preferences?.removeAll(userId, connection);
      // assertSubjectRemovable has locked and checked protected sets above.
      if (this.services.permissionSets)
        await connection.query
          .deleteFrom('authorizationPermissionSetAssignments')
          .where('subjectType', '=', 'user')
          .where('subjectId', '=', userId)
          .execute();
      this.afterRoleScopesCommit(connection, userId);
      this.afterAccountCommit(connection, 'deleted', userId, actorId);
    });
  }

  async enable(
    userId: string,
    actorId = this.requestActorId,
  ): Promise<ManagedUser> {
    const user = await this.transaction(async (connection) => {
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      await this.assertCanAdminister(userId, actorId, 'enable', connection);
      const users = this.services.users.withConnection(connection);
      const previous = this.services.publishUserAccountEvent
        ? await users.get(userId, undefined, 'person')
        : undefined;
      const updated = await users.enable(userId, 'person');
      if (previous?.disabledAt && updated.disabledAt === null)
        this.afterAccountCommit(connection, 'enabled', userId, actorId);
      return updated;
    });
    return this.withRoleScopes(user, this.connection());
  }

  async replaceRoleScope(
    userId: string,
    scopeKey: string,
    value: UserRoleValue,
    actorId = this.requestActorId,
  ): Promise<ManagedUser> {
    const scope = this.requireScope(scopeKey);
    this.validateRoleScopeValue(scope, value);
    await this.transaction(async (connection) => {
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      const user = await this.services.users
        .withConnection(connection)
        .get(userId, undefined, 'person');
      if (!user) {
        throw new UserManagementError(
          'USER_NOT_FOUND',
          `Unknown user: ${userId}`,
          404,
        );
      }
      await this.assertCanAdminister(
        userId,
        actorId,
        'assign-role',
        connection,
      );
      await scope.replace(userId, value, connection, actorId);
      this.afterRoleScopesCommit(connection, userId);
    });
    const user = await this.services.users.get(userId, undefined, 'person');
    if (!user) {
      throw new UserManagementError(
        'USER_NOT_FOUND',
        `Unknown user: ${userId}`,
        404,
      );
    }
    return this.withRoleScopes(user, this.connection());
  }

  async resetPassword(
    userId: string,
    password: string,
    actorId = this.requestActorId,
  ): Promise<void> {
    await this.transaction(async (connection) => {
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      await this.assertCanAdminister(
        userId,
        actorId,
        'reset-password',
        connection,
      );
      await this.services.users
        .withConnection(connection)
        .resetPassword(userId, password);
    });
  }

  async revokeSessions(
    userId: string,
    actorId = this.requestActorId,
  ): Promise<void> {
    await this.transaction(async (connection) => {
      await lockUserForAdministration(connection, userId);
      await this.checkTarget(connection, userId);
      await this.assertCanAdminister(
        userId,
        actorId,
        'revoke-sessions',
        connection,
      );
      await this.services.users
        .withConnection(connection)
        .revokeSessions(userId, 'person');
    });
  }

  private validateCreateRoleScopes(
    submitted: Readonly<Record<string, UserRoleValue>>,
  ): void {
    for (const [key, value] of Object.entries(submitted)) {
      this.validateRoleScopeValue(this.requireScope(key, 400), value);
    }
    for (const scope of this.services.roleScopes.list()) {
      const value = submitted[scope.key];
      if (
        scope.requiredOnCreate &&
        (value === undefined || roleValueIsEmpty(value))
      ) {
        throw new UserManagementError(
          'ROLE_SCOPE_REQUIRED',
          `Role scope "${scope.key}" is required when creating a user`,
        );
      }
    }
  }

  private validateRoleScopeValue(
    scope: UserRoleScope,
    value: UserRoleValue,
  ): void {
    const valid =
      scope.selection === 'single'
        ? typeof value === 'string' && value.trim().length > 0
        : typeof value !== 'string' &&
          value.every((role) => role.trim().length > 0) &&
          new Set(value).size === value.length;
    if (!valid) {
      throw new UserManagementError(
        'INVALID_ROLE_SCOPE_VALUE',
        `Role scope "${scope.key}" requires a ${scope.selection} selection`,
      );
    }
  }

  /**
   * A scope named by the URL that does not exist is a `404`; one named in a request body or filter is invalid input.
   */
  private requireScope(key: string, status: 400 | 404 = 404): UserRoleScope {
    const scope = this.services.roleScopes.get(key);
    if (!scope) {
      throw new UserManagementError(
        'ROLE_SCOPE_NOT_FOUND',
        `Unknown user role scope: ${key}`,
        status,
      );
    }
    return scope;
  }

  private async withRoleScopes(
    user: AdministratedUser,
    connection: ReturnType<DatabaseManager['connection']>,
  ): Promise<ManagedUser> {
    const entries = await Promise.all(
      this.services.roleScopes
        .list()
        .map(
          async (scope) =>
            [scope.key, await scope.get(user.id, connection)] as const,
        ),
    );
    return { ...user, roleScopes: Object.fromEntries(entries) };
  }

  private async withRoleScopesForUsers(
    users: readonly AdministratedUser[],
    connection: ReturnType<DatabaseManager['connection']>,
  ): Promise<readonly ManagedUser[]> {
    const scopes = this.services.roleScopes.list();
    const valuesByScope = await Promise.all(
      scopes.map(async (scope) => {
        const values = scope.getMany
          ? await scope.getMany(
              users.map(({ id }) => id),
              connection,
            )
          : Object.fromEntries(
              await Promise.all(
                users.map(
                  async (user) =>
                    [user.id, await scope.get(user.id, connection)] as const,
                ),
              ),
            );
        return [scope, values] as const;
      }),
    );
    return users.map((user) => ({
      ...user,
      roleScopes: Object.fromEntries(
        valuesByScope.map(([scope, values]) => [
          scope.key,
          values[user.id] ?? (scope.selection === 'multiple' ? [] : ''),
        ]),
      ),
    }));
  }
}

function roleValueIsEmpty(value: UserRoleValue): boolean {
  return typeof value === 'string'
    ? value.trim().length === 0
    : value.length === 0;
}
