import type { DatabaseConnection, RepositoryPolicy } from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type {
  AdministratedUser,
  CreateAdministratedUserInput,
  UpdateAdministratedUserInput,
} from '@nocobase/app-plugin-authentication';

import type { UserPreferencesService } from './preferences/service.js';
import type { UserScopeService } from './user-scopes/service.js';

export type {
  UserScopeCapabilities,
  UserScopeNeeds,
  UserScopeText,
  UserScopeTraceStep,
} from '../shared/user-scope.js';
export type {
  ExplainedUserScope,
  UserScopeCondition,
  UserScopeResolution,
  UserScopeResolveContext,
  UserScopeResolveOptions,
  UserScopeService,
  UserScopeType,
  UserScopeTypeInfo,
} from './user-scopes/service.js';
export {
  BUILT_IN_USER_SCOPE_TYPES,
  UserScopeError,
  type UserScopeErrorCode,
} from './user-scopes/service.js';

export type UserRoleSelection = 'single' | 'multiple';

/**
 * An action of the management API on one account that `UserRoleScope.assertCanAdminister` is asked about. Deleting has
 * its own hook, `assertCanDelete`.
 */
export type UserAdministrationAction =
  | 'update'
  | 'disable'
  | 'enable'
  | 'reset-password'
  | 'revoke-sessions'
  | 'assign-role';
export type UserRoleValue = string | readonly string[];

export interface UserRoleOption {
  readonly value: string;
  readonly label: string;
  readonly labelI18nKey?: string;
  readonly labelI18nNs?: string;
  readonly description?: string;
  /** Defaults to true. Set to false for assignments that this scope may show but not add. */
  readonly assignable?: boolean;
  /** Defaults to true. Set to false for protected assignments that this scope may not revoke. */
  readonly removable?: boolean;
}

export interface UserRoleScope {
  readonly key: string;
  readonly label: string;
  readonly labelI18nKey?: string;
  readonly labelI18nNs?: string;
  readonly selection: UserRoleSelection;
  readonly requiredOnCreate?: boolean;
  /** The scope shows direct roles while authenticated-subject permissions apply separately. */
  readonly hasAuthenticatedDefaultAccess?: boolean | (() => Promise<boolean>);
  readonly defaultValue?: UserRoleValue;
  /**
   * The roles a person may hold. A caller inside a transaction passes its `connection`, so the roles that transaction
   * created are listed and the read never waits for another connection.
   */
  options(connection?: DatabaseConnection): Promise<readonly UserRoleOption[]>;
  get(userId: string, connection: DatabaseConnection): Promise<UserRoleValue>;
  getMany?(
    userIds: readonly string[],
    connection: DatabaseConnection,
  ): Promise<Readonly<Record<string, UserRoleValue>>>;
  findUserIds(
    role: string,
    connection: DatabaseConnection,
  ): Promise<readonly string[]>;
  replace(
    userId: string,
    value: UserRoleValue,
    connection: DatabaseConnection,
    actorId?: string,
  ): Promise<void>;
  /** Checks roles for a future account before issuing or rotating an invitation. */
  assertCanInvite?(
    value: UserRoleValue,
    actorId: string,
    connection: DatabaseConnection,
  ): Promise<void>;
  assertCanDelete?(
    userId: string,
    actorId: string,
    connection: DatabaseConnection,
  ): Promise<void>;
  onDelete?(userId: string, connection: DatabaseConnection): Promise<void>;
  assertCanDisable?(
    userId: string,
    connection: DatabaseConnection,
    actorId?: string,
  ): Promise<void>;
  /**
   * Refuses `actorId` doing `action` to `userId`, such as changing an application owner's account by someone who is
   * not one, by throwing a `UserRoleScopeError`. Called in the action's transaction, before it changes anything,
   * whenever the caller names its actor, as every HTTP route does with the authenticated principal. Authorization of
   * the action itself has already passed; this guards the target.
   */
  assertCanAdminister?(
    userId: string,
    actorId: string,
    action: UserAdministrationAction,
    connection: DatabaseConnection,
  ): Promise<void>;
}

export interface UserRoleScopeRegistry {
  register(scope: UserRoleScope): () => void;
  get(key: string): UserRoleScope | undefined;
  list(): readonly UserRoleScope[];
}

export interface UserAccountEvent {
  readonly type: 'disabled' | 'enabled' | 'deleted';
  readonly userId: string;
  /** Null when the caller did not name an actor. */
  readonly actorId: string | null;
  /** ISO 8601 timestamp of the account change. */
  readonly occurredAt: string;
}

export type UserAccountEventListener = (
  event: UserAccountEvent,
) => void | Promise<void>;

export interface UserAccountEvents {
  subscribe(listener: UserAccountEventListener): () => void;
}

export interface ManagedUser extends AdministratedUser {
  readonly roleScopes: Readonly<Record<string, UserRoleValue>>;
}

export interface ManagedUserPage {
  readonly items: readonly ManagedUser[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface UserManagementOptions {
  readonly roleScopes: readonly {
    key: string;
    label: string;
    labelI18nKey?: string;
    labelI18nNs?: string;
    selection: UserRoleSelection;
    requiredOnCreate: boolean;
    hasAuthenticatedDefaultAccess: boolean;
    defaultValue?: UserRoleValue;
    options: readonly UserRoleOption[];
  }[];
  /** Whether a role scope cleans deleted users up, so `DELETE /users/:userId` can succeed at all. */
  readonly deletionEnabled: boolean;
  /** The password lengths the application accepts, when the account service reports them. */
  readonly passwordPolicy?: {
    readonly minLength: number;
    readonly maxLength: number;
  };
}

/** The fields the user list sorts by. */
export type ManagedUserSortField = 'name' | 'email' | 'createdAt';

export interface ListManagedUsersInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly search?: string;
  readonly status?: 'enabled' | 'disabled';
  readonly roleScope?: string;
  readonly sort?: ManagedUserSortField;
  readonly order?: 'asc' | 'desc';
  readonly role?: string;
}

export interface UpdateManagedUserInput extends UpdateAdministratedUserInput {
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
}

export interface CreateManagedUserInput extends CreateAdministratedUserInput {
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
}

export type UserInvitationStatus =
  'pending' | 'expired' | 'accepted' | 'revoked';

/** An invitation as its inviter and the management page see it; never its token. */
export interface UserInvitation {
  readonly id: string;
  readonly email: string;
  /** `expired` is derived from `expiresAt`. */
  readonly status: UserInvitationStatus;
  readonly invitedBy: { readonly id: string; readonly name: string };
  /** Roles the account gets when it is created on acceptance. */
  readonly roleScopes: Readonly<Record<string, UserRoleValue>>;
  /** What the inviter attached for `onInvitationAccepted` handlers. */
  readonly data: Readonly<Record<string, unknown>>;
  /** Shown to the invitee, for example the names of the projects they join. */
  readonly summary: readonly string[];
  readonly expiresAt: string;
  /** The last successful send; null when sending failed. */
  readonly sentAt: string | null;
  /** The language its email and accept page use; null for invitations created before it was kept. */
  readonly locale: string | null;
  readonly createdAt: string;
}

export interface InviteUsersInput {
  readonly emails: readonly string[];
  readonly invitedBy: string;
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
  /**
   * Handed to every `onInvitationAccepted` handler; key it by the package that
   * reads it, since every handler sees all of it.
   */
  readonly data?: Readonly<Record<string, unknown>>;
  readonly summary?: readonly string[];
  /** The origin links start with when the application config has no `app.publicOrigin`. */
  readonly origin?: string;
  /**
   * The language the email and the accept page use, one of the application's languages; another value is refused.
   * Without it, `inviterLocale`, then the application's default language is used. Resends keep it.
   */
  readonly locale?: string;
  /**
   * The inviter's current interface language, used when `locale` is absent and the application offers it. Unlike
   * `locale`, an unsupported value is ignored rather than refused.
   */
  readonly inviterLocale?: string;
}

/**
 * - `invited`: a shareable link was generated. Domain-authorized original inviters receive it regardless of
 *   email delivery. Accepting the link does not verify ownership of the email address.
 * - `existingUser`: the address already has an account and nothing was sent;
 *   the caller decides what that account gets.
 */
export type UserInvitationResult =
  | {
      readonly email: string;
      readonly outcome: 'invited';
      readonly invitationId: string;
      readonly emailSent: boolean;
      readonly inviteUrl?: string;
    }
  | {
      readonly email: string;
      readonly outcome: 'existingUser';
      readonly userId: string;
    };

/** What the accept page shows to whoever holds the link. */
export interface PublicUserInvitation {
  readonly email: string;
  readonly inviterName: string;
  readonly summary: readonly string[];
  readonly expiresAt: string;
  /** The invitation's language, which the page opens in; null for invitations created before it was kept. */
  readonly locale: string | null;
  /** The password lengths a new account accepts, when the account service reports them. */
  readonly passwordPolicy?: {
    readonly minLength: number;
    readonly maxLength: number;
  };
}

export interface AcceptUserInvitationInput {
  readonly token: string;
  readonly name: string;
  /** Optional sign-in name for a new account; ignored for an existing account. */
  readonly username?: string;
  readonly password: string;
  /**
   * The language the page was showing, kept as a new account's language. An unsupported or missing value falls back
   * to the invitation's language. Ignored for an existing account.
   */
  readonly locale?: string;
}

export interface AcceptedUserInvitation {
  readonly email: string;
  readonly userId: string;
  /** The signed-in invited account accepted the invitation; no account or password was created. */
  readonly existingAccount: boolean;
}

export interface UserInvitationAcceptedContext {
  /** The acceptance's transaction: a handler that throws rolls the whole acceptance back. */
  readonly connection: DatabaseConnection;
  readonly invitationId: string;
  readonly userId: string;
  readonly email: string;
  readonly createdAccount: boolean;
  readonly data: Readonly<Record<string, unknown>>;
}

export type UserInvitationAcceptedHandler = (
  context: UserInvitationAcceptedContext,
) => Promise<void>;

export interface UserManagementService {
  withConnection(connection: DatabaseConnection): UserManagementService;
  assertCanAdminister(
    userId: string,
    actorId: string | undefined,
    action: UserAdministrationAction,
    connection?: DatabaseConnection,
  ): Promise<void>;
  /** Check each supplied policy against the locked target in the mutation transaction. */
  withTargetPolicies(
    policies: readonly RepositoryPolicy[],
    /** Only resolved on a denied target to distinguish a visible account from a missing one. */
    viewPolicy?: () => Promise<RepositoryPolicy>,
    actorId?: string,
  ): UserManagementService;
  get(userId: string, policy?: RepositoryPolicy): Promise<ManagedUser>;
  options(): Promise<UserManagementOptions>;
  list(
    input?: ListManagedUsersInput,
    policy?: RepositoryPolicy,
  ): Promise<ManagedUserPage>;
  create(input: CreateManagedUserInput, actorId?: string): Promise<ManagedUser>;
  /**
   * The account actions below take the acting user as `actorId`, which role scopes check the target against
   * (`UserRoleScope.assertCanAdminister`). Leave it out only for the application's own server-side work, which acts
   * for nobody.
   */
  update(
    userId: string,
    input: UpdateManagedUserInput,
    actorId?: string,
  ): Promise<ManagedUser>;
  disable(userId: string, actorId?: string): Promise<ManagedUser>;
  enable(userId: string, actorId?: string): Promise<ManagedUser>;
  replaceRoleScope(
    userId: string,
    scope: string,
    value: UserRoleValue,
    actorId?: string,
  ): Promise<ManagedUser>;
  resetPassword(
    userId: string,
    password: string,
    actorId?: string,
  ): Promise<void>;
  revokeSessions(userId: string, actorId?: string): Promise<void>;
  /** `locale` is the deleting person's language, passed to the account removal hooks for their own records. */
  remove(userId: string, actorId: string, locale?: string): Promise<void>;
  /** Invites each address; one without an account gets a link by email. */
  invite(input: InviteUsersInput): Promise<UserInvitationResult[]>;
  /** Pending and expired invitations, newest first; only `invitedBy`'s when given. */
  listInvitations(input?: {
    readonly invitedBy?: string;
  }): Promise<UserInvitation[]>;
  getInvitation(id: string): Promise<UserInvitation | undefined>;
  /** Rotates a pending invitation's link and period; emails it unless sendEmail is false. */
  resendInvitation(
    id: string,
    input?: {
      readonly origin?: string;
      readonly sendEmail?: boolean;
      readonly actorId?: string;
      /** The email's language for an invitation created before languages were kept; otherwise its own is used. */
      readonly inviterLocale?: string;
    },
  ): Promise<UserInvitationResult>;
  revokeInvitation(id: string): Promise<void>;
  lookupInvitation(token: string): Promise<PublicUserInvitation>;
  /**
   * Accepts only the invitation identified by the token, in one transaction. An existing account must match
   * authenticatedUserId, which the caller obtains from the authenticated session, never from request input.
   */
  acceptInvitation(
    input: AcceptUserInvitationInput,
    authenticatedUserId?: string,
  ): Promise<AcceptedUserInvitation>;
  /** Registers what accepting an invitation also does; returns what removes it. */
  onInvitationAccepted(handler: UserInvitationAcceptedHandler): () => void;
}

export class UserManagementError extends Error {
  constructor(
    readonly code:
      | 'USER_DELETION_NOT_CONFIGURED'
      | 'SELF_DELETE_NOT_ALLOWED'
      | 'USER_NOT_FOUND'
      | 'ROLE_SCOPE_NOT_FOUND'
      | 'ROLE_SCOPE_REQUIRED'
      | 'INVALID_ROLE_SCOPE_VALUE'
      | 'INVALID_INVITATION'
      | 'INVITATION_NOT_FOUND'
      | 'INVITATION_EXPIRED'
      | 'INVITATION_ACCEPTED'
      | 'INVITATION_REVOKED'
      | 'INVITATION_CLOSED'
      | 'INVITATION_SIGN_IN_REQUIRED',
    message: string,
    readonly status: 400 | 404 | 409 = 400,
  ) {
    super(message);
    this.name = 'UserManagementError';
  }
}

/** An application-defined role scope can reject a user-management operation. */
export class UserRoleScopeError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: 400 | 403 | 404 | 409 = 400,
  ) {
    super(message);
    this.name = 'UserRoleScopeError';
  }
}

export const userRoleScopeRegistryToken: ServiceToken<UserRoleScopeRegistry> =
  createServiceToken<UserRoleScopeRegistry>(
    '@nocobase/app-plugin-users/role-scopes',
  );

export const userAccountEventsToken: ServiceToken<UserAccountEvents> =
  createServiceToken<UserAccountEvents>(
    '@nocobase/app-plugin-users/account-events',
  );

/** Trusted directory writers only. Use the live mutation's transaction, never profile input. */
export type SetPrimaryDepartment = (
  connection: DatabaseConnection,
  userIds: readonly string[],
  departmentId: string | null,
) => Promise<void>;

export const setPrimaryDepartmentToken: ServiceToken<SetPrimaryDepartment> =
  createServiceToken<SetPrimaryDepartment>(
    '@nocobase/app-plugin-users/set-primary-department',
  );

export const userManagementServiceToken: ServiceToken<UserManagementService> =
  createServiceToken<UserManagementService>(
    '@nocobase/app-plugin-users/service',
  );

/** The first administrator, created only while the user table is empty. */
export interface InitialAdminConfig {
  readonly username?: string;
  readonly email?: string;
  readonly password?: string;
}

export interface UsersConfig {
  /**
   * Read by the authentication plugin's default-administrator seed. Left out entirely, the seed creates
   * `nocobase` / `admin@nocobase.com` / `admin123`; set at all, it needs a password.
   */
  readonly initialAdmin?: InitialAdminConfig;
  /** Disable when an application provides its own assignment scope. */
  readonly permissionSets?: boolean;
  readonly invitations?: {
    /** Named application mailer; otherwise the application default is used. */
    readonly mailer?: string;
    /** The notification Channel invitation emails go through; `system-email` by default. */
    readonly emailChannel?: string;
  };
}

/**
 * Resolves a user scope, an ordered list of conditions such as "these users" or "everyone with this role", into the
 * enabled people it names, and holds the condition types other plugins register (`register()`), such as a department
 * or a manager chain.
 */
export const userScopeServiceToken: ServiceToken<UserScopeService> =
  createServiceToken<UserScopeService>(
    '@nocobase/app-plugin-users/user-scopes',
  );

export const userPreferencesServiceToken: ServiceToken<UserPreferencesService> =
  createServiceToken<UserPreferencesService>(
    '@nocobase/app-plugin-users/preferences',
  );
