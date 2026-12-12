import { ApiError } from '@nocobase/app-server/router';

import { NOTIFICATION_ERROR_DOMAIN } from '../http-errors.js';
import type { NotificationLogCursor } from '../store.js';

/** An ISO 8601 instant with a time zone, as the store writes `createdAt`; `Date.parse` alone accepts far more. */
const ISO_INSTANT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/u;

/** An opaque cursor: the creation time and id of the last item of a page, newest first. */
export function encodePageToken(item: NotificationLogCursor): string {
  return Buffer.from(
    JSON.stringify({ createdAt: item.createdAt, id: item.id }),
  ).toString('base64url');
}

export function parsePageToken(value: string): NotificationLogCursor {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    );
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'createdAt' in parsed &&
      'id' in parsed &&
      typeof parsed.createdAt === 'string' &&
      typeof parsed.id === 'string' &&
      parsed.id.length > 0 &&
      parsed.id.length <= 191 &&
      ISO_INSTANT.test(parsed.createdAt) &&
      Number.isFinite(Date.parse(parsed.createdAt))
    )
      // The database compares the instant as it is written, so it is passed on in one form every dialect reads.
      return {
        createdAt: new Date(parsed.createdAt).toISOString(),
        id: parsed.id,
      };
  } catch {
    // Reported below as an invalid token.
  }
  throw new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_PAGE_TOKEN',
    domain: NOTIFICATION_ERROR_DOMAIN,
    message: 'pageToken is not a token this list returned.',
    fieldViolations: [
      {
        field: 'pageToken',
        description: 'pageToken is not a token this list returned.',
      },
    ],
  });
}
