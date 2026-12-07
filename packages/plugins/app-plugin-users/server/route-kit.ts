/**
 * What a user-management route file is built from: its guards, permission helpers, audit description, idempotent
 * submission, error mapping, security events and the request and response schemas.
 *
 * Every route of the `users` resource is one file under `server/routes/users/` that imports only from this entry and
 * the plugin's other public entries, so an application can eject one of them with `nocobase plugin eject` and change
 * the copy, while everything the copy imports from here keeps following the plugin's upgrades.
 *
 * @module
 */
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  ApiError,
  apiErrorHandler,
  executeIdempotentMutation,
  repositoryIdempotencyToken,
} from '@nocobase/app-server/router';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { Context, ErrorHandler, MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';

import { auditOperationName } from './audit-operation-name.js';
import {
  requireUserAction,
  toUsersApiError,
  type AuthorizedContext,
} from './routes/support.js';
import {
  userManagementServiceToken,
  type UserManagementService,
} from './tokens.js';

export {
  BareIdempotencyKeyHeader,
  CreateUserInput,
  DeleteUserQuery,
  IdempotencyKeyHeader,
  ListUsersQuery,
  ManagedUserSchema,
  ReplaceUserRoleScopeInput,
  ResetUserPasswordInput,
  UpdateUserInput,
  UserManagementOptionsSchema,
  UserParams,
  UserRoleScopeParams,
  UsersPageMeta,
} from './routes/schemas.js';

/**
 * The Hono environment of a user-management route once `requireSignIn()` has run: the signed-in session (`auth`) and
 * the caller's authorization context (`authz`). A route's handlers get it from the kit's middleware; the route file
 * itself creates a plain `new Hono()`.
 */
export interface UsersApiEnv {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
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
): MiddlewareHandler<UsersApiEnv> {
  return every(
    container.resolve(authenticationToken).required(),
    container.resolve(authorizationToken).middleware(),
  );
}

/**
 * Requires `action` on the user the path's `:userId` names, or on every user when `target` is `'*'`, before the request's
 * input is validated: a caller without permission learns nothing about what a valid request looks like or which users
 * exist. Given several actions, any one of them is enough; the handler then checks what the input actually needs.
 */
export function requireUserPermission(
  action: string | readonly string[],
  target: 'path' | '*' = 'path',
): MiddlewareHandler<UsersApiEnv> {
  const actions = typeof action === 'string' ? [action] : action;
  return async (context, next) => {
    const userId = target === '*' ? '*' : (context.req.param('userId') ?? '');
    for (const [index, each] of actions.entries()) {
      try {
        await requireUserAction(context, userId, each);
        break;
      } catch (error) {
        if (
          index === actions.length - 1 ||
          !(error instanceof AuthorizationDeniedError)
        )
          throw error;
      }
    }
    await next();
  };
}

/**
 * Checks what an update of `userId` asks for: `update` to change any field other than `roleScopes` (or for an empty
 * update), and `assign-role` to change `roleScopes`. A field an application adds to the update counts as a profile field.
 */
export async function authorizeUserUpdate(
  context: AuthorizedContext,
  userId: string,
  input: { readonly roleScopes?: unknown },
): Promise<void> {
  if (
    input.roleScopes === undefined ||
    Object.keys(input).some((key) => key !== 'roleScopes')
  )
    await requireUserAction(context, userId, 'update');
  if (input.roleScopes !== undefined)
    await requireUserAction(context, userId, 'assign-role');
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
  const users = container.resolve(userManagementServiceToken);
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
  const result = await executeIdempotentMutation({
    connection: container.resolve(databaseManagerToken).connection(),
    key,
    principal,
    operation: `${context.req.method} ${new URL(context.req.url).pathname}`,
    input,
    authorize: () => undefined,
    authorizeReplay: () => authorizeReplay(users, context, input),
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
): Promise<void> {
  const userId = context.req.param('userId');
  await requireUserAction(context, userId ?? '*', 'read');
  if (!userId || context.req.method === 'DELETE') return;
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
