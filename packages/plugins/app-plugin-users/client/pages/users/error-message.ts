import { ApiClientError } from '@nocobase/app-client';

/**
 * What the server's `reason` means to the viewer, for the reasons a user-management request can answer with. A reason
 * missing here falls back to the HTTP status.
 */
const REASON_MESSAGES: Readonly<Record<string, string>> = {
  LAST_ASSIGNMENT: 'management.errors.lastAssignment',
  PROTECTED_ROLE_ASSIGNMENT: 'management.errors.protectedRole',
  SELF_DELETE_NOT_ALLOWED: 'management.errors.selfDelete',
  USER_DELETION_NOT_CONFIGURED: 'management.errors.deletionNotConfigured',
  INVITATION_CLOSED: 'management.errors.invitationClosed',
  INVITATION_LINK_FORBIDDEN: 'management.errors.invitationLinkForbidden',
  INVALID_INVITATION: 'management.errors.invalidInvitation',
  USER_EMAIL_CONFLICT: 'management.errors.emailConflict',
  USER_USERNAME_CONFLICT: 'management.errors.usernameConflict',
  INVALID_USERNAME: 'management.errors.invalidUsername',
  USER_IDENTITY_CONFLICT: 'management.identityConflict',
  PASSWORD_TOO_SHORT: 'management.passwordPolicy',
  PASSWORD_TOO_LONG: 'management.passwordPolicy',
  SERVICE_ACCOUNT_NO_PASSWORD: 'management.errors.serviceAccountPassword',
  ROLE_SCOPE_REQUIRED: 'management.errors.roleScopeRequired',
  INVALID_ROLE_SCOPE_VALUE: 'management.errors.invalidRoleScopeValue',
  ROLE_SCOPE_NOT_FOUND: 'management.errors.roleScopeNotFound',
};

/** The standard error body's `status`, such as `FAILED_PRECONDITION`, when the error carries one. */
function errorStatusName(error: unknown): unknown {
  if (!(error instanceof ApiClientError)) return undefined;
  const body: unknown = error.payload;
  const payload: unknown =
    typeof body === 'object' && body !== null
      ? Reflect.get(body, 'error')
      : undefined;
  return typeof payload === 'object' && payload !== null
    ? Reflect.get(payload, 'status')
    : undefined;
}

/** The translation key of what went wrong: the server's reason when it is known, otherwise its status. */
export function settingsErrorKey(error: unknown): string {
  const status: unknown =
    typeof error === 'object' && error !== null
      ? Reflect.get(error, 'status')
      : undefined;
  const reason = error instanceof ApiClientError ? error.reason : undefined;
  if (reason && Object.hasOwn(REASON_MESSAGES, reason))
    return REASON_MESSAGES[reason];
  // The account's or the record's current state forbids the action; the request itself was well formed.
  if (errorStatusName(error) === 'FAILED_PRECONDITION')
    return 'management.errors.precondition';
  return status === 400
    ? 'management.invalidRequest'
    : status === 401
      ? 'management.sessionEnded'
      : status === 403
        ? 'management.denied'
        : status === 404
          ? 'management.missing'
          : status === 409
            ? 'management.conflict'
            : 'management.failed';
}
