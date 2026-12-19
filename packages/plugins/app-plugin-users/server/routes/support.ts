import { UserAdministrationError } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { ApiError, type ApiErrorStatus } from '@nocobase/app-server/router';
import { PermissionSetLastAssignmentError } from '@nocobase/authorization/permission-sets';

import { InvitationEmailConflict } from '../invitations/rules.js';
import { UserPreferenceError } from '../preferences/service.js';
import {
  UserManagementError,
  UserRoleScopeError,
  UserScopeError,
} from '../tokens.js';

// Helpers behind `../route-kit.ts`, which is what a route file imports.

/** A request context that carries the caller's authorization, as `authorization.middleware()` sets it. */
export interface AuthorizedContext {
  get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
}

/** @deprecated Use guardUsers and bind the resulting users resource policy to the target. */
export async function requireUserAction(
  context: AuthorizedContext,
  userId: string,
  action: string,
): Promise<void> {
  await context.get('authz').require({
    resource: { type: 'user', id: userId },
    action,
  });
}

/**
 * The standard error for a domain error the user-management API raises, or `undefined` for anything else, which the
 * framework renders when it recognizes it and rethrows otherwise. A defect that surfaces as a `TypeError` therefore
 * reaches the caller as an internal error, never as invalid input.
 */
export function toUsersApiError(error: unknown): ApiError | undefined {
  if (
    error instanceof UserManagementError ||
    error instanceof UserRoleScopeError
  )
    return new ApiError({
      status:
        error.code === 'INVITATION_CLOSED' ? 'ABORTED' : statusOf(error.status),
      reason: error.code,
      domain: 'users',
      message: error.message,
      cause: error,
    });
  // Disabling or deleting an account can take away the last assignment of a Permission Set the application must keep
  // someone able to use.
  if (error instanceof PermissionSetLastAssignmentError)
    return new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'LAST_ASSIGNMENT',
      domain: 'authorization',
      message: error.message,
      cause: error,
    });
  if (error instanceof UserPreferenceError)
    return new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: error.code,
      domain: 'users',
      message: error.message,
      cause: error,
    });
  if (error instanceof UserAdministrationError) {
    const field =
      error instanceof InvitationEmailConflict
        ? `emails.${error.index}`
        : error.code === 'INVALID_USERNAME'
          ? 'username'
          : undefined;
    return new ApiError({
      status:
        error.code === 'USER_NOT_FOUND'
          ? 'NOT_FOUND'
          : error.code.endsWith('_CONFLICT')
            ? 'ALREADY_EXISTS'
            : 'INVALID_ARGUMENT',
      reason: error.code,
      domain: 'authentication',
      message: error.message,
      ...(field
        ? { fieldViolations: [{ field, description: error.message }] }
        : {}),
      cause: error,
    });
  }
  return undefined;
}

export function toUserScopeApiError(error: unknown): ApiError | undefined {
  if (!(error instanceof UserScopeError)) return undefined;
  const field =
    error.index === undefined
      ? 'conditions'
      : `conditions.${error.index}${error.field ? `.${error.field}` : ''}`;
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: error.code,
    domain: 'users',
    message: error.message,
    fieldViolations: [{ field, description: error.message }],
    cause: error,
  });
}

/** An unknown token names no invitation: the body refers to it, so it is invalid input rather than a missing URL. */
export function toInvitationTokenError(error: unknown): ApiError | undefined {
  if (
    !(error instanceof UserManagementError) ||
    error.code !== 'INVITATION_NOT_FOUND'
  )
    return undefined;
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: error.code,
    domain: 'users',
    message: error.message,
    fieldViolations: [{ field: 'token', description: error.message }],
    cause: error,
  });
}

/**
 * `UserManagementError` and `UserRoleScopeError` carry the HTTP-style status a role scope chose. A `409` there means
 * the account's current state forbids the operation, which the standard body reports as `FAILED_PRECONDITION`.
 */
function statusOf(status: 400 | 403 | 404 | 409): ApiErrorStatus {
  if (status === 403) return 'PERMISSION_DENIED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'FAILED_PRECONDITION';
  return 'INVALID_ARGUMENT';
}
