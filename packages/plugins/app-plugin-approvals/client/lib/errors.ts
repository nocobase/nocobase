/**
 * What a failed request tells the person (ui.md sections 1 and 3.3): pages branch on `reason`, never on `message`,
 * and fall back to a generic text with the request id.
 */
import { ApiClientError } from '@nocobase/app-client';

import type { Translate } from './i18n.js';

export interface FieldViolation {
  readonly field: string;
  readonly description: string;
}

/** The reasons the pages have their own wording for (`center.errors.<reason>`). */
const KNOWN_REASONS = new Set([
  'DOCUMENT_CHANGED',
  'HAS_DOCUMENTS',
  'DRAFT_HAS_CONFLICTS',
  'DOCUMENT_NOT_FOUND',
  'TASK_NOT_FOUND',
  'TASK_NOT_PENDING',
  'NOT_PARTICIPANT',
  'NOT_INITIATOR',
  'NOT_ASSIGNEE',
  'PERMISSION_DENIED',
  'APPROVAL_DISABLED',
  'APPROVAL_FLOW_NOT_FOUND',
  'INVALID_DOCUMENT_STATE',
  'ACTION_NOT_ALLOWED',
  'WITHDRAW_NOT_ALLOWED',
  'COMMENT_REQUIRED',
  'FIELD_NOT_WRITABLE',
  'FIELD_REQUIRED',
  'INVALID_RETURN_TARGET',
  'INVALID_ASSIGNEE',
  'ASSIGNEE_UNAVAILABLE',
  'AGENT_NOT_ALLOWED',
  'ENV_MISSING',
  'DRAFT_CHANGED',
  'VERSION_ACTIVE',
  'VERSION_FROZEN',
  'VERSION_NOT_FOUND',
  'DEFINITION_INVALID',
  'CODE_NOT_ALLOWED',
  'APPROVAL_BUSY',
  'UPLOAD_BUSY',
]);

export const isNetworkError = (error: unknown): boolean =>
  !(error instanceof ApiClientError) ||
  error.status === 0 ||
  error.status >= 500;

export const errorReason = (error: unknown): string | undefined =>
  error instanceof ApiClientError ? error.reason : undefined;

export const errorStatus = (error: unknown): number | undefined =>
  error instanceof ApiClientError ? error.status : undefined;

function payloadError(error: unknown): Record<string, unknown> | undefined {
  if (!(error instanceof ApiClientError)) return undefined;
  const payload = error.payload as { error?: Record<string, unknown> } | null;
  return payload && typeof payload === 'object' ? payload.error : undefined;
}

export function errorMetadata(error: unknown): Record<string, unknown> {
  const metadata = payloadError(error)?.metadata;
  return metadata && typeof metadata === 'object'
    ? (metadata as Record<string, unknown>)
    : {};
}

/** `values.reason` → `reason`; nested paths keep their tail (`values.items[2].qty` → `items[2].qty`). */
export function fieldViolations(error: unknown): FieldViolation[] {
  const list = payloadError(error)?.fieldViolations;
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== 'object') return [];
    const { field, description } = entry as Record<string, unknown>;
    if (typeof field !== 'string') return [];
    return [
      {
        field: field.replace(/^values\./, ''),
        description: typeof description === 'string' ? description : '',
      },
    ];
  });
}

/**
 * What a failed request tells the person, worded with `t`. A reason has its own wording (`center.errors.<reason>`)
 * when it is one of this plugin's or one of `reasons`, the ones an extension words in its own namespace.
 */
export function errorMessage(
  t: Translate,
  error: unknown,
  reasons?: ReadonlySet<string>,
): string {
  if (isNetworkError(error) && errorStatus(error) !== 500)
    return t('center.errors.network');
  const reason = errorReason(error);
  if (
    reason === 'DEFINITION_INVALID' &&
    errorMetadata(error)['rebuild'] === true
  )
    return t('center.errors.rebuildApproval');
  if (reason === 'HOOK_FAILED') {
    const metadata = errorMetadata(error);
    return t(
      metadata['cause'] === 'external_read_timeout'
        ? 'center.errors.externalReadTimeout'
        : 'center.errors.HOOK_FAILED',
    );
  }
  if (reason === 'NO_ASSIGNEE') {
    // A server without `stepName` still names the step, by its key rather than a message key or an empty name.
    const metadata = errorMetadata(error);
    const named = [metadata['stepName'], metadata['nodeKey']].find(
      (value): value is string => typeof value === 'string' && !!value.trim(),
    );
    if (named) return t('center.errors.NO_ASSIGNEE', { stepName: named });
  }
  const localized = payloadError(error)?.localizedMessage as
    { message?: unknown } | undefined;
  if (reason && (KNOWN_REASONS.has(reason) || reasons?.has(reason)))
    return t(`center.errors.${reason}`, errorMetadata(error));
  if (typeof localized?.message === 'string') return localized.message;
  // Each field already says what is wrong with it; the page only points there.
  if (fieldViolations(error).length) return t('center.errors.fieldsInvalid');
  const requestId =
    error instanceof ApiClientError ? error.requestId : undefined;
  return requestId
    ? t('center.errors.genericWithId', { requestId })
    : t('center.errors.generic');
}

/** Keep an ambiguous result pending in the host submission controller, including HTTP timeouts. */
export function throwSubmissionError(error: unknown): never {
  if (
    errorStatus(error) === 408 ||
    errorReason(error) === 'REQUEST_TIMEOUT' ||
    !errorReason(error)
  )
    throw new Error('Unconfirmed approval request.', { cause: error });
  throw error;
}
