import type { ResourceAction } from '@nocobase/authorization/core';
import {
  USERS_ACTIONS,
  USERS_PAGE,
  legacyUserActions,
  type UsersAction,
} from '../../shared/access.js';
import {
  registerUserRecordAccess,
  setPrimaryDepartment,
} from '../record-access.js';
import { InvitationWork } from '../invitations/lifecycle.js';
import { registerInvitationTemplate } from '../invitations/template.js';
import { registerNotificationUserLocales } from '../preferences/notification-locales.js';
import { createApplicationUserRoleScope } from '../services/permission-set-scope.js';
import { databaseManagerToken } from '@nocobase/db';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  type AdministratedUser,
  userAdministrationServiceToken,
} from '@nocobase/app-plugin-authentication';
import type { DatabaseConnection } from '@nocobase/db';
import {
  resolveConfigStoreType,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import { i18nToken } from '@nocobase/app-server/i18n';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import { createNotificationMailer } from '../invitations/notification-mailer.js';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  type UsersConfig,
  setPrimaryDepartmentToken,
  userAccountEventsToken,
  userManagementServiceToken,
  userPreferencesServiceToken,
  userRoleScopeRegistryToken,
  userScopeServiceToken,
} from '../tokens.js';
import { createUserAccountEvents } from '../services/account-events.js';
import { createUserScopeService } from '../user-scopes/service.js';
import { createUserPreferencesService } from '../preferences/service.js';
import {
  createUserManagementService,
  createUserRoleScopeRegistry,
} from '../services/users.js';

/** The cap `UserAdministrationService.list` applies to a page. */
const ACCOUNT_PAGE_SIZE = 100;

function startShutdownOperation(
  operation: () => void | Promise<void>,
): Promise<void> {
  try {
    return Promise.resolve(operation());
  } catch (error) {
    return Promise.reject(
      error instanceof Error
        ? error
        : new Error('Users shutdown operation failed.', { cause: error }),
    );
  }
}

export class UsersProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-users';
  private releasePermissionSetScope?: () => void;
  private releaseSubjectType?: () => void;
  private releaseInvitationTemplate?: () => void;
  private notificationUserLocales = false;

  private readonly invitationWork = new InvitationWork();
  private invitationMailer?: ReturnType<typeof createNotificationMailer>;

  public override register(): void {
    // Stored mailer references are available only after database startup.
    if (resolveConfigStoreType(this.app.config) === 'none')
      this.invitationMailer = createNotificationMailer(this.app);
    const accountEvents = createUserAccountEvents((error, event) => {
      const container = this.app.container;
      const message = 'User account event listener failed.';
      const details = { err: error, ...event };
      if (container.has(loggingToken)) {
        container
          .resolve(loggingToken)
          .getLogger('users')
          .error(details, message);
      } else {
        console.error(message, details);
      }
    });
    this.app.container.singleton(
      setPrimaryDepartmentToken,
      () => setPrimaryDepartment,
    );
    this.app.container.singleton(userAccountEventsToken, () => ({
      subscribe: (listener) => accountEvents.subscribe(listener),
    }));
    this.app.container.singleton(userRoleScopeRegistryToken, () =>
      createUserRoleScopeRegistry(),
    );
    this.app.container.singleton(userScopeServiceToken, (resolver) =>
      createUserScopeService({
        database: resolver.resolve(databaseManagerToken),
        users: resolver.resolve(userAdministrationServiceToken),
        roleScopes: resolver.resolve(userRoleScopeRegistryToken),
      }),
    );
    this.app.container.singleton(userPreferencesServiceToken, (resolver) =>
      createUserPreferencesService({
        database: resolver.resolve(databaseManagerToken),
      }),
    );
    this.app.container.singleton(userManagementServiceToken, (resolver) => {
      // An application may be assembled without authorization; user
      // management still works, it just has no assignments to protect.
      const permissionSets = resolver.has(authorizationToken)
        ? resolver.resolve(authorizationToken).permissionSets
        : undefined;
      const identity = this.app.config.get<AppIdentityConfig>('app');
      return createUserManagementService({
        database: resolver.resolve(databaseManagerToken),
        mailer: (this.invitationMailer ??= createNotificationMailer(this.app)),
        invitationWork: this.invitationWork,
        site: {
          ...(identity?.publicOrigin
            ? { publicOrigin: identity.publicOrigin }
            : {}),
          publicBasePath: this.app.publicBasePath,
          appTitle:
            this.app.config.get<string>('client.app.title') ?? this.app.appName,
        },
        users: resolver.resolve(userAdministrationServiceToken),
        roleScopes: resolver.resolve(userRoleScopeRegistryToken),
        preferences: resolver.resolve(userPreferencesServiceToken),
        publishUserAccountEvent: (event) => accountEvents.publish(event),
        ...(resolver.has(i18nToken)
          ? { i18n: resolver.resolve(i18nToken) }
          : {}),
        ...(permissionSets === undefined ? {} : { permissionSets }),
        onRoleScopesChanged: (userId) =>
          permissionSets?.notifyAssignmentsChanged({
            type: 'user',
            id: userId,
          }),
      });
    });
  }

  public override async boot(): Promise<void> {
    this.releaseInvitationTemplate ??= await registerInvitationTemplate(
      this.app,
    );
    this.notificationUserLocales ||= await registerNotificationUserLocales(
      this.app,
      () => this.app.container.resolve(userPreferencesServiceToken),
    );
    if (
      !this.releasePermissionSetScope &&
      this.app.container.has(authorizationToken) &&
      this.app.config.get<UsersConfig>('users')?.permissionSets !== false
    ) {
      this.releasePermissionSetScope = this.app.container
        .resolve(userRoleScopeRegistryToken)
        .register(
          createApplicationUserRoleScope(
            this.app.container.resolve(authorizationToken).permissionSets,
          ),
        );
    }
    // An application may be assembled without authorization, and boot may run twice.
    if (!this.app.container.has(authorizationToken) || this.releaseSubjectType)
      return Promise.resolve();
    const authorization = this.app.container.resolve(authorizationToken);
    // A disabled account can no longer act, so it holds nothing any more.
    this.releaseSubjectType = authorization.subjects.add<DatabaseConnection>(
      'user',
      {
        filterActive: (ids, connection) => this.enabledUserIds(ids, connection),
        // A sharing rule names people: a service account, such as a system key's, acts as no person.
        filterShareable: (ids, connection) => this.personIds(ids, connection),
        administration: {
          title: {
            key: 'options.subjectTypes.user',
            ns: '@nocobase/app-plugin-authorization',
          },
          selection: {
            type: 'collection',
            list: async (query, context) => {
              const policy = await context.authz.policy(USERS_ACTIONS.view);
              const users = this.app.container.resolve(
                userAdministrationServiceToken,
              );
              const result = await users.list(
                { ...query, status: 'enabled' },
                policy,
              );
              return {
                items: result.items.map((user) => ({
                  id: user.id,
                  title: user.name,
                  description: memberDescription(user),
                })),
                total: result.total,
              };
            },
            resolve: async (ids, context) => {
              const policy = await context.authz.policy(USERS_ACTIONS.view);
              const users = this.app.container.resolve(
                userAdministrationServiceToken,
              );
              const items = [];
              const unique = [...new Set(ids)];
              for (let i = 0; i < unique.length; i += ACCOUNT_PAGE_SIZE) {
                const result = await users.list(
                  {
                    userIds: unique.slice(i, i + ACCOUNT_PAGE_SIZE),
                    pageSize: ACCOUNT_PAGE_SIZE,
                  },
                  policy,
                );
                items.push(...result.items);
              }
              return items.map((user) => ({
                id: user.id,
                title: user.name,
                description: memberDescription(user),
              }));
            },
          },
        },
      },
    );
    const ns = '@nocobase/app-plugin-users';
    const title = (key: string) => ({ key, ns });
    const settings = (key: string) => ({
      key: 'settings.' + key,
      ns: '@nocobase/app-plugin-authorization',
    });
    const management = {
      requires: ['view'],
      humanOnly: title('humanOnly.manageAccounts'),
    };
    registerUserRecordAccess(authorization.recordAccess, () =>
      this.app.container.has(databaseManagerToken)
        ? this.app.container.resolve(databaseManagerToken).connection()
        : undefined,
    );
    authorization.resources.define({
      recordAccess: [
        'allRecords',
        'users.self',
        'users.myDepartment',
        'users.nonProtected',
        'customFilter',
      ],
      id: USERS_ACTIONS.view.resource.id,
      surface: 'settings',
      title: title('management.users'),
      // Better Auth owns the singular Collection, including service accounts.
      collection: 'user',
      usedOn: [USERS_PAGE.resource.id],
      legacyAliases: [{ type: 'user', id: '*', actions: legacyUserActions }],
      actions: {
        view: { title: settings('readUsers'), risk: 'sensitive' },
        invite: {
          title: title('invitations.invite'),
          on: 'create',
          ...management,
        },
        create: { title: settings('createUsers'), ...management },
        edit: { title: settings('updateUsers'), ...management },
        delete: {
          title: title('management.delete'),
          ...management,
          risk: 'high',
        },
        disable: {
          title: title('management.disable'),
          ...management,
          risk: 'sensitive',
        },
        enable: { title: title('management.enable'), ...management },
        assignRole: {
          title: settings('assignRole'),
          ...management,
          risk: 'high',
        },
        resetPassword: {
          title: title('management.resetPassword'),
          ...management,
          risk: 'sensitive',
        },
        revokeSessions: {
          title: title('management.revokeSessions'),
          ...management,
          risk: 'sensitive',
        },
      } satisfies Record<UsersAction, ResourceAction>,
    });
    return Promise.resolve();
  }

  private shutdownPromise?: Promise<void>;

  public override shutdown(): Promise<void> {
    this.releaseInvitationTemplate?.();
    this.releaseInvitationTemplate = undefined;
    this.shutdownPromise ??= this.closeInvitations();
    return this.shutdownPromise;
  }

  private async closeInvitations(): Promise<void> {
    this.invitationWork.stop();
    const results = await Promise.allSettled([
      startShutdownOperation(() => this.invitationMailer?.close()),
      startShutdownOperation(() => this.invitationWork.wait()),
    ]);
    this.releasePermissionSetScope?.();
    this.releasePermissionSetScope = undefined;
    this.releaseSubjectType?.();
    this.releaseSubjectType = undefined;
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length)
      throw new AggregateError(
        failures.map((result): unknown => result.reason),
        'Invitation shutdown failed.',
      );
  }

  /**
   * Asks this plugin's own user administration which of these accounts are
   * still enabled, one page per batch rather than one query per account.
   */
  private async personIds(
    ids: readonly string[],
    connection?: DatabaseConnection,
  ): Promise<readonly string[]> {
    const service = this.app.container.resolve(userAdministrationServiceToken);
    const users = connection ? service.withConnection(connection) : service;
    const people: string[] = [];
    for (let start = 0; start < ids.length; start += ACCOUNT_PAGE_SIZE) {
      const page = await users.list({
        userIds: ids.slice(start, start + ACCOUNT_PAGE_SIZE),
        kind: 'person',
        pageSize: ACCOUNT_PAGE_SIZE,
      });
      people.push(...page.items.map((user) => user.id));
    }
    return people;
  }

  private async enabledUserIds(
    ids: readonly string[],
    connection?: DatabaseConnection,
  ): Promise<readonly string[]> {
    const service = this.app.container.resolve(userAdministrationServiceToken);
    const users = connection ? service.withConnection(connection) : service;
    const enabled: string[] = [];
    for (let start = 0; start < ids.length; start += ACCOUNT_PAGE_SIZE) {
      const page = await users.list({
        userIds: ids.slice(start, start + ACCOUNT_PAGE_SIZE),
        status: 'enabled',
        pageSize: ACCOUNT_PAGE_SIZE,
      });
      enabled.push(...page.items.map((user) => user.id));
    }
    return enabled;
  }
}

/**
 * What a role's member list shows under a user's name: the email people recognize, or the username of an account
 * without one. Only people are listed; a service account, should one ever reach here, never shows its generated
 * address.
 */
function memberDescription(user: AdministratedUser): string | undefined {
  if (user.kind === 'service') return undefined;
  return user.email || user.username;
}
