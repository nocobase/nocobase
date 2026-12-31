import { ApiError } from '@nocobase/app-server/router';

import { NOTIFICATION_ERROR_DOMAIN } from '../http-errors.js';
import type { NotificationLogCursor } from '@nocobase/notification';

/** An ISO 8601 instant with a time zone, as the store writes `createdAt`; `Date.parse` alone accepts far more. */
const ISO_INSTANT =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/u;

/**
 * Whether `value` is an ISO instant on a real calendar day, in years 1 to 9999 once in UTC. `Date` rolls February 30
 * over to March and accepts year 0, which PostgreSQL refuses, so the written date is compared with the parsed one.
 */
function isInstant(value: string): boolean {
  const match = ISO_INSTANT.exec(value);
  if (!match) return false;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return false;
  const [year, month, day, hour, minute, second] = match
    .slice(1, 7)
    .map(Number);
  if (hour > 23 || minute > 59 || second > 59) return false;
  const calendar = new Date(Date.UTC(2000, month - 1, day));
  calendar.setUTCFullYear(year);
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() !== month - 1 ||
    calendar.getUTCDate() !== day
  )
    return false;
  const utcYear = new Date(time).getUTCFullYear();
  return year >= 1 && utcYear >= 1 && utcYear <= 9999;
}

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
      !parsed.id.includes('\0') &&
      isInstant(parsed.createdAt)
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
