import { hashToken } from './invitations/rules.js';
/**
 * What the plugin's route files are built from: guards, permission checks, audit descriptions, idempotent submission,
 * error handling and the request and response schemas. A route file imports only from here and the plugin's other
 * public entries, so a copy an application ejects keeps following the plugin's upgrades.
 *
 * @module
 */
import { scrypt } from 'node:crypto';
import {
  USERS_ACTIONS,
  userAction,
  type UsersAction,
} from '../shared/access.js';
export { USERS_ACTIONS };
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import {
  authenticationToken,
  credentialHolds,
  type AuthEnv,
  type AuthSession,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { checkDelegation } from '@nocobase/app-plugin-authorization/server/route-kit';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  executeIdempotentMutation,
  repositoryIdempotencyToken,
} from '@nocobase/app-server/router';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import {
  databaseManagerToken,
  type DatabaseConnection,
  type RepositoryPolicy,
} from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { Context, ErrorHandler, MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';

import { auditOperationName } from './audit-operation-name.js';
import type { ManagedUserSchema, UserScopeUserView } from './routes/schemas.js';
import {
  toInvitationTokenError,
  toUserScopeApiError,
  toUsersApiError,
  type AuthorizedContext,
} from './routes/support.js';
import {
  UserManagementError,
  userManagementServiceToken,
  type ManagedUser,
  type UserManagementService,
  type UserRoleValue,
} from './tokens.js';

export * from './routes/schemas.js';
export { requireUserAction } from './routes/support.js';

/**
 * The Hono environment of a user-management route once `requireSignIn()` has run: the signed-in session (`auth`) and
 * the caller's authorization context (`authz`). A route's handlers get it from the kit's middleware; the route file
 * itself creates a plain `new Hono()`.
 */
export interface UsersApiEnv {
  Variables: AuthEnv['Variables'] &
    AuthorizationEnv['Variables'] & {
      userPolicies: readonly RepositoryPolicy[];
    };
}

/** Keep API key responses within the documented directory fields, even if the account service adds fields. */
export function toDirectoryUser(
  user: ManagedUser,
): Pick<ManagedUser, keyof typeof ManagedUserSchema.shape> {
  return {
    id: user.id,
    name: user.name,
    ...(user.username === undefined ? {} : { username: user.username }),
    email: user.email,
    emailVerified: user.emailVerified,
    disabledAt: user.disabledAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    roleScopes: user.roleScopes,
  };
}

/** A user as the caller sees it: a request made with a key or by an agent gets the documented directory fields only. */
export function userView(
  context: Context<UsersApiEnv>,
  user: ManagedUser,
): ManagedUser | ReturnType<typeof toDirectoryUser> {
  return context.get('authz').identity.keyScope ||
    context.get('auth')?.credential
    ? toDirectoryUser(user)
    : user;
}

/** An operation the user-management audit log names, with its translated label. */
export type UserAuditOperation = Parameters<typeof auditOperationName>[0];

/**
 * The first middleware of every user-management route: answers `401` without a signed-in user, then resolves the
 * caller's authorization context. It runs before the audit description, the permission check and every validator, so an
 * anonymous request learns nothing else about the route.
 */
export function requireSignIn(
  container: ServiceContainer,
  options: { readonly scopedKeys?: boolean } = {},
): MiddlewareHandler<UsersApiEnv> {
  return every(
    container.resolve(authenticationToken).required(options),
    container.resolve(authorizationToken).middleware(),
  );
}

/**
 * Check availability before validation. PATCH selects the policies it actually
 * needs after parsing the body. Other handlers have exactly one operation.
 */
export function guardUsers(
  container: ServiceContainer,
  action: UsersAction | readonly UsersAction[],
): MiddlewareHandler<UsersApiEnv> {
  const authz = container.resolve(authorizationToken);
  const checks =
    typeof action === 'string'
      ? USERS_ACTIONS[action]
      : action.map((name) => USERS_ACTIONS[name]);
  return every(
    authz.guard(checks),
    async (context: Context<UsersApiEnv>, next) => {
      if ('resource' in checks)
        context.set('userPolicies', [
          await context.get('authz').policy(checks),
        ]);
      await next();
    },
  );
}

/**
 * @deprecated Use guardUsers for new routes. Copies ejected before resource
 * policies still call this without a container. A single write must bind its
 * policy before submitUserChange, while PATCH selects the required policies
 * in authorizeUserUpdate after parsing the request.
 */
export function requireUserPermission(
  action: string | readonly string[],
  _target: 'path' | '*' = 'path',
): MiddlewareHandler<UsersApiEnv> {
  const actions = typeof action === 'string' ? [action] : action;
  const checks = actions.map((name) => USERS_ACTIONS[userAction(name)]);
  // Legacy handlers query without a policy, even for a single account.
  // Another action in the array must never bypass the full-directory check.
  if (checks.includes(USERS_ACTIONS.view)) {
    return async (context, next) => {
      const { read } = await context.get('authz').policy(USERS_ACTIONS.view);
      if (read !== true && (!read || read.scope !== true))
        throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
      await next();
    };
  }
  return async (context, next) => {
    const authz = context.get('authz');
    if (typeof action === 'string') {
      context.set('userPolicies', [await authz.policy(checks[0])]);
    } else if (!(await authz.can(checks))) {
      throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
    }
    await next();
  };
}

/**
 * Checks what an update of `userId` asks for: `update` to change any field other than `roleScopes` (or for an empty
 * update), and `assign-role` to change `roleScopes`. A field an application adds to the update counts as a profile field.
 */
export async function authorizeUserUpdate(
  context: Context<UsersApiEnv>,
  _userId: string,
  input: { readonly roleScopes?: unknown },
): Promise<void> {
  const policies: RepositoryPolicy[] = [];
  const bind = async (action: 'edit' | 'assignRole') => {
    if (!(await credentialHolds(context.get('auth'), `users/${action}`)))
      throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
    policies.push(await context.get('authz').policy(USERS_ACTIONS[action]));
  };
  if (
    input.roleScopes === undefined ||
    Object.keys(input).some((key) => key !== 'roleScopes')
  )
    await bind('edit');
  if (input.roleScopes !== undefined) await bind('assignRole');
  context.set('userPolicies', policies);
}

/**
 * Declares the audit event of a user-management route: the operation's translated name, and the user the path names
 * or, for a creation, the user the response returns.
 */
export function describeUserAudit(
  operation: UserAuditOperation,
): MiddlewareHandler {
  return describeAudit({
    operationName: auditOperationName(operation),
    resource: 'user',
    target: (context) => ({
      collection: 'user',
      key: context.req.param('userId'),
    }),
    resolveTargets: ({ response }, context) => ({
      collection: 'user',
      key:
        context.req.param('userId') ?? auditRecordKey(response, 'data', 'id'),
    }),
  });
}

/** The id of the authenticated principal acting on an account, which role scopes are asked about. */
export function actorOf(context: AuthorizedContext): string {
  return context.get('authz').identity.principal.id;
}

// An invitation has no account yet against which to evaluate a record filter.
export async function requireInvitationRoleAccess(
  context: AuthorizedContext & { get(key: 'auth'): AuthSession | undefined },
): Promise<void> {
  if (!(await credentialHolds(context.get('auth'), 'users/assignRole')))
    throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
  const { read } = await context.get('authz').policy(USERS_ACTIONS.assignRole);
  if (read !== true && (!read || read.scope !== true))
    throw new AuthorizationDeniedError({ effect: 'deny', reasons: [] });
}

/**
 * Refuses a request made with a scoped credential that adds an application role whose permissions the credential could
 * not grant itself. Roles the account in `held` already has may stay, and any may be removed. Without a scoped
 * credential, the role scope's own rules decide.
 */
export async function requireRoleDelegation(
  container: ServiceContainer,
  context: AuthorizedContext,
  roles: UserRoleValue | undefined,
  held: UserRoleValue = [],
): Promise<void> {
  const authz = context.get('authz');
  if (
    !authz.identity.keyScope ||
    !Array.isArray(roles) ||
    !container.has(authorizationToken)
  )
    return;
  const host = container.resolve(authorizationToken);
  for (const role of roles as readonly string[]) {
    if (held.includes(role)) continue;
    const set = await host.permissionSets.get(role);
    // An unknown role is refused as invalid input where the change is made.
    if (set)
      await checkDelegation(
        host,
        authz,
        set.grants,
        [],
        host.permissionSets.protection(role)?.unrestricted,
      );
  }
}

/** The application roles a user change submits, as the body of an update or of a single role scope. */
function submittedRoles(input: unknown): UserRoleValue | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { roleScopes, scope, value } = input as {
    roleScopes?: Readonly<Record<string, UserRoleValue>>;
    scope?: string;
    value?: UserRoleValue;
  };
  return scope === 'app' ? value : roleScopes?.app;
}

// The operation UUID supplies a stable salt across retries and instances. Never give
// the receipt's fast JSON digest a password, including in an ejected create route.
async function receiptInput(
  input: unknown,
  key: string,
  principal: string,
  operation: string,
): Promise<unknown> {
  if (
    !input ||
    typeof input !== 'object' ||
    !('password' in input) ||
    typeof input.password !== 'string'
  )
    return input;
  const salt = JSON.stringify(['users.password.v1', principal, operation, key]);
  const password = JSON.stringify(input.password);
  const commitment = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
  return { ...input, password: { scrypt: commitment.toString('hex') } };
}

/** Options of `submitUserChange()`. */
export interface SubmitUserChangeOptions {
  /**
   * Runs `execute` in one database transaction even when operation receipts are off, and hands it that transaction's
   * connection: whatever the route writes with it commits or rolls back together with the user change.
   */
  readonly transaction: true;
}

/**
 * Runs one user change for a request. When the application keeps operation receipts (`repositoryIdempotencyToken`),
 * the request's `Idempotency-Key` header makes a retry answer the first result instead of changing the user again,
 * and `execute` runs in the receipt's transaction; `input` is what identifies a retry with the same key. Without
 * receipts, `execute` gets the plain service, unless `{ transaction: true }` asks for a transaction either way.
 *
 * `execute` receives the user-management service bound to the transaction and, with `{ transaction: true }`, the
 * transaction's connection for the route's own writes; a write that fails there rolls the user change back.
 */
export function submitUserChange<T>(
  container: ServiceContainer,
  context: Context<UsersApiEnv>,
  input: unknown,
  execute: (users: UserManagementService) => Promise<T>,
): Promise<T>;
export function submitUserChange<T>(
  container: ServiceContainer,
  context: Context<UsersApiEnv>,
  input: unknown,
  execute: (
    users: UserManagementService,
    transaction: DatabaseConnection,
  ) => Promise<T>,
  options: SubmitUserChangeOptions,
): Promise<T>;
export async function submitUserChange<T>(
  container: ServiceContainer,
  context: Context<UsersApiEnv>,
  input: unknown,
  execute: (
    users: UserManagementService,
    transaction: DatabaseConnection,
  ) => Promise<T>,
  options?: SubmitUserChangeOptions,
): Promise<T> {
  const service = container.resolve(userManagementServiceToken);
  const policies = context.get('userPolicies');
  const roles = submittedRoles(input);
  if (roles && context.get('authz').identity.keyScope) {
    // Like the view below, read before the write transaction takes SQLite's only connection. An account outside the
    // assignment scope counts as holding nothing, so the refusal does not tell what it holds.
    const userId = context.req.param('userId');
    const target = userId
      ? await service.get(userId, policies.at(-1)).catch((error: unknown) => {
          if (error instanceof UserManagementError) return undefined;
          throw error;
        })
      : undefined;
    await requireRoleDelegation(
      container,
      context,
      roles,
      target?.roleScopes.app,
    );
  }
  // A view resolver may query the directory. Finish that lookup before locking the account
  // in a write transaction, which owns the only connection on SQLite.
  const scopedTarget =
    context.req.param('userId') &&
    policies.some(
      ({ read }) => read !== true && (!read || read.scope !== true),
    );
  const view = scopedTarget
    ? await context
        .get('authz')
        .policy(USERS_ACTIONS.view)
        .catch((error: unknown) => {
          if (error instanceof AuthorizationDeniedError) return undefined;
          throw error;
        })
    : undefined;
  const users = service.withTargetPolicies(
    policies,
    view ? async () => view : undefined,
    actorOf(context),
  );
  const protection = container.has(repositoryIdempotencyToken)
    ? container.resolve(repositoryIdempotencyToken)
    : undefined;
  const key = context.req.header('Idempotency-Key');
  if (!protection || (!protection.required && !key)) {
    if (key)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        domain: 'users',
        reason: 'IDEMPOTENCY_UNAVAILABLE',
        message: 'Operation receipts are unavailable.',
      });
    if (!options?.transaction)
      return (execute as (users: UserManagementService) => Promise<T>)(users);
    return container
      .resolve(databaseManagerToken)
      .transaction((transaction) =>
        execute(users.withConnection(transaction), transaction),
      );
  }
  if (!key)
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      domain: 'users',
      reason: 'OPERATION_KEY_REQUIRED',
      message: 'Standard writes require an Idempotency-Key header.',
    });
  const principal = await protection.principal(context);
  if (!principal)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      domain: 'users',
      reason: 'PRINCIPAL_REQUIRED',
      message: 'An authenticated principal is required.',
    });
  const operation = `${context.req.method} ${new URL(context.req.url).pathname}`;
  const result = await executeIdempotentMutation<T>({
    connection: container.resolve(databaseManagerToken).connection(),
    key,
    principal,
    operation,
    input: await receiptInput(input, key, principal, operation),
    authorize: () => undefined,
    authorizeReplay: (saved) => authorizeReplay(users, context, input, saved),
    execute: (transaction) =>
      execute(users.withConnection(transaction), transaction),
  });
  context.header('Idempotency-Replayed', String(result.replayed));
  return result.data;
}

/** A replayed result is only shown to a caller who could still make the change it records. */
async function authorizeReplay(
  users: UserManagementService,
  context: Context<UsersApiEnv>,
  input: unknown,
  saved: unknown,
): Promise<void> {
  const target = context.req.param('userId');
  const view = await context.get('authz').policy(USERS_ACTIONS.view);
  if (context.req.method === 'DELETE') return;
  // A create receipt names the account in the saved result, not in the URL.
  // The caller may since have lost access to this particular account.
  const userId =
    target ??
    (saved && typeof saved === 'object' && 'id' in saved
      ? saved.id
      : undefined);
  if (typeof userId !== 'string' || !userId)
    throw new Error('Missing account in user receipt');
  await users.get(userId, view);
  // Creation still requires both action grants. Only submitted scopes
  // performed an assignment against this particular account.
  if (
    !target &&
    !(
      input &&
      typeof input === 'object' &&
      'roleScopes' in input &&
      input.roleScopes &&
      Object.keys(input.roleScopes).length
    )
  )
    return;
  for (const policy of context.get('userPolicies'))
    await users.get(userId, policy);
  if (!target) return;
  if (context.req.method === 'PATCH') {
    if (
      !input ||
      typeof input !== 'object' ||
      !('roleScopes' in input) ||
      Object.keys(input).some((key) => key !== 'roleScopes')
    )
      await users.assertCanAdminister(userId, actorOf(context), 'update');
    if (input && typeof input === 'object' && 'roleScopes' in input)
      await users.assertCanAdminister(userId, actorOf(context), 'assign-role');
    return;
  }
  const action = context.req.path.includes('/roleScopes/')
    ? 'assign-role'
    : context.req.path.endsWith('/resetPassword')
      ? 'reset-password'
      : context.req.path.endsWith('/revokeSessions')
        ? 'revoke-sessions'
        : context.req.path.endsWith('/disable')
          ? 'disable'
          : 'enable';
  await users.assertCanAdminister(userId, actorOf(context), action);
}

/**
 * Writes a structured event to the application's `security` log, naming the acting principal and the user acted on.
 * Nothing is written when the request answered a replayed result, or when the application has no logging.
 */
export function logUserSecurityEvent(
  container: ServiceContainer,
  context: AuthorizedContext & { readonly res: Response },
  event: string,
  targetUserId: string,
  details: Readonly<Record<string, unknown>> = {},
): void {
  if (context.res.headers.get('Idempotency-Replayed') === 'true') return;
  if (!container.has(loggingToken)) return;
  container
    .resolve(loggingToken)
    .getLogger('security')
    .info(
      { event, actorId: actorOf(context), targetUserId, ...details },
      event,
    );
}

/**
 * The `onError` handler of a user-management router: answers the plugin's domain errors (an unknown user, a role
 * scope's refusal, an identity conflict, the last assignment of a protected Permission Set) in the standard error body
 * and hands everything else to the application's handling, so an unexpected failure stays an internal error.
 */
export const handleUsersApiError: ErrorHandler = (error, context) =>
  apiErrorHandler(toUsersApiError(error) ?? error, context);

/** The `onError` handler of the public invitation routes: an unknown token is invalid input on `token`. */
export const handleInvitationTokenError: ErrorHandler = (error, context) =>
  apiErrorHandler(
    toInvitationTokenError(error) ?? toUsersApiError(error) ?? error,
    context,
  );

/** The `onError` handler of the user scope routes: a scope error names the condition it is about. */
export const handleUserScopeApiError: ErrorHandler = (error, context) =>
  apiErrorHandler(
    toUserScopeApiError(error) ?? toUsersApiError(error) ?? error,
    context,
  );

/** Declares the audit event of a route that sends an invitation, keeping the invitation link out of the record. */
export function describeInvitationAudit(
  operation: UserAuditOperation,
): MiddlewareHandler {
  return describeAudit({
    operationName: auditOperationName(operation),
    redact: { fields: ['inviteUrl'] },
    target: (context) => ({
      collection: 'userInvitations',
      key: context.req.param('invitationId'),
    }),
    resolveTargets: ({ response }, context) => {
      const collection = 'userInvitations';
      const key = context.req.param('invitationId');
      if (key) return { collection, key };
      const data =
        response && typeof response === 'object' && 'data' in response
          ? response.data
          : undefined;
      return {
        targets: Array.isArray(data)
          ? data.flatMap((item) => {
              const id = auditRecordKey(item, 'invitationId');
              return id === undefined ? [] : [{ collection, key: id }];
            })
          : [],
      };
    },
  });
}

/**
 * The signed-in user's id, whose preferences a request reads or writes. Given the id the client expected, a request
 * queued under another account is refused.
 */
export function preferenceOwnerOf(
  context: { get(key: 'auth'): { user: { id: string } } },
  expectedUserId?: string,
): string {
  const id = context.get('auth').user.id;
  if (expectedUserId !== undefined && expectedUserId !== id) {
    throw new ApiError({
      status: 'ABORTED',
      domain: 'users',
      reason: 'USER_PREFERENCE_IDENTITY_CHANGED',
      message: 'The signed-in account changed.',
    });
  }
  return id;
}

/** The error responses every route that writes a preference documents. */
export const preferenceErrorResponses: Record<
  400 | 401 | 403 | 500,
  ReturnType<typeof apiErrorResponse>
> = {
  400: apiErrorResponse(
    400,
    'A key or value is invalid or too large, or there are too many preferences (`INVALID_PREFERENCE_KEY`, `INVALID_PREFERENCE_VALUE`, `TOO_MANY_PREFERENCES`).',
  ),
  401: apiErrorResponse(401),
  403: apiErrorResponse(403),
  500: apiErrorResponse(500),
};

/** A person as the user scope routes answer them. */
export function toUserScopeUser(user: {
  id: string;
  name: string;
  username?: string;
  email: string;
}): UserScopeUserView {
  return {
    id: user.id,
    name: user.name,
    ...(user.username ? { username: user.username } : {}),
    email: user.email,
  };
}

/** Per route and server process. Bound memory even for random invalid tokens. */
export function invitationTokenLimit(): (token: string) => void {
  const windows = new Map<string, { until: number; count: number }>();
  return (token) => {
    const now = Date.now();
    for (const [key, entry] of windows) {
      if (entry.until > now) break;
      windows.delete(key);
    }
    const key = hashToken(token);
    let entry = windows.get(key);
    if (!entry) {
      if (windows.size >= 10000) windows.delete(windows.keys().next().value!);
      entry = { until: now + 60000, count: 0 };
      windows.set(key, entry);
    }
    if (++entry.count > 10)
      throw new ApiError({
        status: 'RESOURCE_EXHAUSTED',
        reason: 'RATE_LIMITED',
        domain: 'users',
        message: 'Too many invitation requests. Try again later.',
      });
  };
}
