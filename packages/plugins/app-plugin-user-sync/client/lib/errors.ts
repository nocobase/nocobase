import { ApiClientError } from '@nocobase/app-client';

import { isGroup } from '../../shared/values.js';

export interface UserSyncFailure {
  /** The server's explanation in the viewer's language, or undefined when it gave none. */
  readonly message?: string;
  /** The translation key of the explanation when the server gave none. */
  readonly key: string;
  readonly reason?: string;
  readonly status?: number;
  readonly requestId?: string;
  /** The settings the failure is about, such as `connection.baseUrl`. */
  readonly paths: readonly string[];
  /** What the server added about the failure, such as who started another sync. */
  readonly metadata: Readonly<Record<string, unknown>>;
}

/** What a failed request means to the administrator. Only texts of user sync itself are shown as they are. */
export function describeError(error: unknown): UserSyncFailure {
  if (!(error instanceof ApiClientError))
    return { key: 'errors.failed', paths: [], metadata: {} };
  const { payload, reason, status, requestId } = error;
  const body = isGroup(payload) && isGroup(payload.error) ? payload.error : {};
  const localized = isGroup(body.localizedMessage) ? body.localizedMessage : {};
  const metadata = isGroup(body.metadata) ? body.metadata : {};
  const own = reason?.startsWith('USER_SYNC_');
  const text = localized.message ?? body.message;
  return {
    ...(own && typeof text === 'string' ? { message: text } : {}),
    key:
      status === 403
        ? 'errors.denied'
        : status === 400
          ? 'errors.invalid'
          : status === 413
            ? 'errors.tooLarge'
            : 'errors.failed',
    reason,
    status,
    requestId,
    metadata,
    paths:
      typeof metadata.path === 'string'
        ? [metadata.path]
        : Array.isArray(metadata.fields)
          ? metadata.fields.filter((path) => typeof path === 'string')
          : [],
  };
}
