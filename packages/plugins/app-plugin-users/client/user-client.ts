import type { ApiClient } from '@nocobase/app-client';

import type { UserScopeText } from '../shared/user-scope.js';

export type UserRoleValue = string | readonly string[];

export interface UserRoleOption {
  readonly value: string;
  readonly label: string;
  readonly labelI18nKey?: string;
  readonly labelI18nNs?: string;
  readonly description?: string;
  readonly assignable?: boolean;
  readonly removable?: boolean;
}

export interface UserRoleScopeOption {
  readonly key: string;
  readonly label: string;
  readonly labelI18nKey?: string;
  readonly labelI18nNs?: string;
  readonly selection: 'single' | 'multiple';
  readonly requiredOnCreate: boolean;
  readonly hasAuthenticatedDefaultAccess?: boolean;
  readonly defaultValue?: UserRoleValue;
  readonly options: readonly UserRoleOption[];
}

export interface UsersOptions {
  readonly roleScopes: readonly UserRoleScopeOption[];
  /** Whether the application configured user deletion; absent from a server that predates it, which means no. */
  readonly deletionEnabled?: boolean;
  /** The password lengths the application accepts, when the server reports them. */
  readonly passwordPolicy?: {
    readonly minLength: number;
    readonly maxLength: number;
  };
}

export interface ManagedUser {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly disabledAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly roleScopes: Readonly<Record<string, UserRoleValue>>;
}

export interface ManagedUserPage<TUser extends ManagedUser = ManagedUser> {
  readonly items: readonly TUser[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface ListUsersInput {
  readonly page?: number;
  readonly pageSize?: number;
  /** Matches name, username and email. */
  readonly q?: string;
  readonly status?: 'enabled' | 'disabled';
  /** Newest first when omitted. */
  readonly sort?: 'name' | 'email' | 'createdAt';
  readonly order?: 'asc' | 'desc';
  readonly roleScope?: string;
  readonly role?: string;
}

export interface CreateUserInput {
  readonly name: string;
  readonly username?: string;
  readonly email: string;
  readonly password: string;
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
}

export interface UpdateUserInput {
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
  readonly name?: string;
  readonly username?: string | null;
  readonly email?: string;
}

export interface UserInvitation {
  readonly id: string;
  readonly email: string;
  readonly status: 'pending' | 'expired' | 'accepted' | 'revoked';
  readonly invitedBy: { readonly id: string; readonly name: string };
  readonly roleScopes: Readonly<Record<string, UserRoleValue>>;
  readonly data: Readonly<Record<string, unknown>>;
  readonly summary: readonly string[];
  readonly expiresAt: string;
  readonly sentAt: string | null;
  /** The email's language; null for invitations created before it was kept. */
  readonly locale: string | null;
  readonly createdAt: string;
}

export interface InviteUsersInput {
  readonly emails: readonly string[];
  readonly roleScopes?: Readonly<Record<string, UserRoleValue>>;
  /** The email's language; the caller's interface language when omitted. */
  readonly locale?: string;
}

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

export interface PublicUserInvitation {
  readonly email: string;
  readonly inviterName: string;
  readonly summary: readonly string[];
  readonly expiresAt: string;
  /** The invitation's language, which the page opens in; null for older invitations. */
  readonly locale: string | null;
  /** The password lengths a new account accepts, when the server reports them. */
  readonly passwordPolicy?: {
    readonly minLength: number;
    readonly maxLength: number;
  };
}

export interface AcceptUserInvitationInput {
  readonly token: string;
  readonly name: string;
  readonly username?: string;
  readonly password: string;
  /** The language the page shows, kept as a new account's language. */
  readonly locale?: string;
}

export interface AcceptedUserInvitation {
  readonly email: string;
  readonly existingAccount: boolean;
}

/** One condition of a user scope: a registered type's key and that type's parameters. */
export interface UserScopeCondition {
  readonly type: string;
  readonly params?: unknown;
}

/** A person as the user scope picker shows them. */
export interface UserScopeUser {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly email: string;
}

export interface ResolvedUserScope {
  /** Every enabled person the conditions name, without duplicates, in the order each first appears. */
  readonly userIds: readonly string[];
  readonly total: number;
  /** The first `previewSize` people, with names. */
  readonly users: readonly UserScopeUser[];
  /** The person the scope was resolved for, when the viewer may see them. */
  readonly subject?: UserScopePerson | null;
  /** How the conditions that work their people out in steps found them. */
  readonly traces?: readonly UserScopeTraceResult[];
}

export interface UserScopePerson {
  readonly id: string;
  readonly name: string;
}

/** How one condition got from the person it was resolved for to its people. */
export interface UserScopeTraceResult {
  /** The position of the condition. */
  readonly condition: number;
  readonly steps: readonly UserScopeTraceStepView[];
  readonly total: number;
  /** The first people found, with names. */
  readonly users: readonly UserScopePerson[];
  /** The steps are left out, because they could tell of someone the viewer may not see. */
  readonly withheld?: boolean;
}

export interface UserScopeTraceStepView {
  readonly label: UserScopeText;
  readonly note?: UserScopeText;
  readonly users?: readonly UserScopePerson[];
}

export interface UserScopeCandidatePage {
  readonly items: readonly UserScopeUser[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

/** Addresses as people type them: one per line, or separated by commas, semicolons or spaces. */
export function parseEmailList(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(/[\s,;，；]+/u)) {
    const email = part.trim().toLowerCase();
    if (email) seen.add(email);
  }
  return [...seen];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

export function isEmailAddress(value: string): boolean {
  return EMAIL.test(value);
}

interface DataResponse<T> {
  readonly data: T;
}

interface ListResponse<T> {
  readonly data: readonly T[];
  readonly meta: {
    readonly page: number;
    readonly pageSize: number;
    readonly total: number;
  };
}

/**
 * The User management API. The methods that return users take the user type as a type argument, for an application
 * whose own routes add fields, such as `client.get<ManagedUser & { phone: string | null }>(id)`. `create` and `update`
 * send their whole input as the request body, so extra fields an application's routes accept travel in the same request.
 */
export class UsersClient {
  constructor(private readonly api: ApiClient) {}

  get<TUser extends ManagedUser = ManagedUser>(userId: string): Promise<TUser> {
    return this.getData<TUser>(`users/${encodeURIComponent(userId)}`);
  }

  options(): Promise<UsersOptions> {
    return this.getData<UsersOptions>('users/options');
  }

  list<TUser extends ManagedUser = ManagedUser>(
    input: ListUsersInput = {},
  ): Promise<ManagedUserPage<TUser>> {
    return this.api
      .request<ListResponse<TUser>>({
        path: 'users',
        query: Object.fromEntries(
          Object.entries(input).filter(([, value]) => value !== undefined),
        ),
      })
      .then(({ data, meta }) => ({ items: data, ...meta }));
  }

  /** `signal` abandons the request, as `useSubmission` does when its wait times out. */
  create<TUser extends ManagedUser = ManagedUser>(
    input: CreateUserInput,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<TUser> {
    return this.send<TUser>('users', 'POST', input, idempotencyKey, signal);
  }

  /** `signal` abandons the request, as `useSubmission` does when its wait times out. */
  update<TUser extends ManagedUser = ManagedUser>(
    userId: string,
    input: UpdateUserInput,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<TUser> {
    return this.send<TUser>(
      `users/${encodeURIComponent(userId)}`,
      'PATCH',
      input,
      idempotencyKey,
      signal,
    );
  }

  disable<TUser extends ManagedUser = ManagedUser>(
    userId: string,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<TUser> {
    return this.send<TUser>(
      `users/${encodeURIComponent(userId)}/disable`,
      'POST',
      undefined,
      idempotencyKey,
      signal,
    );
  }

  enable<TUser extends ManagedUser = ManagedUser>(
    userId: string,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<TUser> {
    return this.send<TUser>(
      `users/${encodeURIComponent(userId)}/enable`,
      'POST',
      undefined,
      idempotencyKey,
      signal,
    );
  }

  replaceRoleScope(
    userId: string,
    scope: string,
    value: UserRoleValue,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<ManagedUser> {
    return this.send<ManagedUser>(
      `users/${encodeURIComponent(userId)}/roleScopes/${encodeURIComponent(scope)}`,
      'PUT',
      { value },
      idempotencyKey,
      signal,
    );
  }

  async resetPassword(
    userId: string,
    password: string,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<void> {
    await this.api.request({
      path: `users/${encodeURIComponent(userId)}/resetPassword`,
      method: 'POST',
      json: { password },
      ...(signal ? { signal } : {}),
      ...(idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : {}),
    });
  }

  async remove(
    userId: string,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<void> {
    await this.api.request({
      path: `users/${encodeURIComponent(userId)}`,
      method: 'DELETE',
      query: { confirm: true },
      ...(signal ? { signal } : {}),
      ...(idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : {}),
    });
  }

  async revokeSessions(
    userId: string,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<void> {
    await this.api.request({
      path: `users/${encodeURIComponent(userId)}/revokeSessions`,
      ...(signal ? { signal } : {}),
      ...(idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : {}),
      method: 'POST',
    });
  }

  listInvitations(): Promise<UserInvitation[]> {
    return this.getData<UserInvitation[]>('users/invitations');
  }

  invite(input: InviteUsersInput): Promise<UserInvitationResult[]> {
    return this.send<UserInvitationResult[]>(
      'users/invitations',
      'POST',
      input,
    );
  }

  resendInvitation(
    invitationId: string,
    sendEmail: boolean = true,
  ): Promise<UserInvitationResult> {
    return this.send<UserInvitationResult>(
      `users/invitations/${encodeURIComponent(invitationId)}/resend?sendEmail=${sendEmail}`,
      'POST',
    );
  }

  async revokeInvitation(invitationId: string): Promise<void> {
    await this.api.request({
      path: `users/invitations/${encodeURIComponent(invitationId)}`,
      method: 'DELETE',
    });
  }

  /** Public: what the accept page shows to whoever holds the link. */
  lookupInvitation(token: string): Promise<PublicUserInvitation> {
    return this.send<PublicUserInvitation>('users/invitations/lookup', 'POST', {
      token,
    });
  }

  /** Creates an unverified account, or accepts from the invited account's authenticated session. */
  acceptInvitation(
    input: AcceptUserInvitationInput,
  ): Promise<AcceptedUserInvitation> {
    return this.send<AcceptedUserInvitation>(
      'users/invitations/accept',
      'POST',
      input,
    );
  }

  /**
   * The enabled people a scope names, for `subjectId` (the signed-in user by default) where a condition is relative to
   * a person; an unusable condition is an `ApiClientError` whose field names it.
   */
  resolveScope(
    conditions: readonly UserScopeCondition[],
    previewSize?: number,
    subjectId?: string,
  ): Promise<ResolvedUserScope> {
    return this.send<ResolvedUserScope>('users/scopes/resolve', 'POST', {
      conditions,
      ...(previewSize === undefined ? {} : { previewSize }),
      ...(subjectId ? { subjectId } : {}),
    });
  }

  /** Enabled people matching `q` one page at a time, or the enabled ones among `ids` in that order. */
  listScopeCandidates(
    input: {
      readonly q?: string;
      readonly page?: number;
      readonly pageSize?: number;
      readonly ids?: readonly string[];
    } = {},
  ): Promise<UserScopeCandidatePage> {
    const { ids, ...rest } = input;
    // No ids name nobody; the server would read an empty list as no filter and answer with everyone.
    if (ids && ids.length === 0)
      return Promise.resolve({
        items: [],
        page: 1,
        pageSize: rest.pageSize ?? 0,
        total: 0,
      });
    return this.api
      .request<ListResponse<UserScopeUser>>({
        path: 'users/scopes/candidates',
        query: Object.fromEntries(
          Object.entries({
            ...rest,
            ...(ids ? { ids: ids.join(',') } : {}),
          }).filter(([, value]) => value !== undefined && value !== ''),
        ),
      })
      .then(({ data, meta }) => ({ items: data, ...meta }));
  }

  private getData<T>(path: string): Promise<T> {
    return this.api.request<DataResponse<T>>({ path }).then(({ data }) => data);
  }

  private send<T>(
    path: string,
    method: 'POST' | 'PATCH' | 'PUT',
    json?: unknown,
    idempotencyKey?: string,
    signal?: AbortSignal,
  ): Promise<T> {
    return this.api
      .request<DataResponse<T>>({
        path,
        method,
        ...(signal ? { signal } : {}),
        ...(idempotencyKey
          ? { headers: { 'Idempotency-Key': idempotencyKey } }
          : {}),
        ...(json === undefined ? {} : { json }),
      })
      .then(({ data }) => data);
  }
}
