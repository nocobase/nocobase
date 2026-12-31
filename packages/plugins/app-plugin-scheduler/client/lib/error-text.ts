/** What a refused request means, in the reader's language. */
import { SCHEDULER_ERROR_REASONS } from '../../shared/types.js';
import { errorReason } from './api.js';

const ERROR_KEYS: Readonly<Record<string, string>> = {
  [SCHEDULER_ERROR_REASONS.alreadyRunning]: 'actions.errors.alreadyRunning',
  [SCHEDULER_ERROR_REASONS.operationDisabled]:
    'actions.errors.operationDisabled',
  [SCHEDULER_ERROR_REASONS.notRetryable]: 'actions.errors.notRetryable',
  [SCHEDULER_ERROR_REASONS.inactive]: 'actions.errors.inactive',
  [SCHEDULER_ERROR_REASONS.unavailable]: 'actions.errors.unavailable',
  SCHEDULE_ACCESS_REQUIRED: 'errors.SCHEDULE_ACCESS_REQUIRED',
  SCHEDULE_MANAGE_REQUIRED: 'errors.SCHEDULE_MANAGE_REQUIRED',
  SCHEDULE_NOT_FOUND: 'errors.SCHEDULE_NOT_FOUND',
  OCCURRENCE_NOT_FOUND: 'errors.OCCURRENCE_NOT_FOUND',
  SCHEDULER_CONFIG_READ_ONLY: 'errors.SCHEDULER_CONFIG_READ_ONLY',
  CONFIG_REVISION_CONFLICT: 'config.retention.conflict',
};

/**
 * The translated explanation of a known reason. Nothing for any other error: its message is the server's English, so
 * the caller's translated title stands alone.
 */
export function errorText(
  t: (key: string) => string,
  error: unknown,
): string | undefined {
  const reason = errorReason(error);
  return reason !== undefined && Object.hasOwn(ERROR_KEYS, reason)
    ? t(ERROR_KEYS[reason])
    : undefined;
}
