import type { MailSyncCursor } from '../../../shared/mail.js';

import type { GmailCursorValue } from './types.js';

export function gmailCursor(
  historyId: string,
  pageToken?: string,
  capturedAt?: string,
  pending?: string[],
  removed?: string[],
): MailSyncCursor {
  return {
    value: {
      historyId,
      ...(pending?.length || removed?.length
        ? {
            pending: JSON.stringify(pending ?? []),
            removed: JSON.stringify(removed ?? []),
          }
        : {}),
      ...(pageToken ? { pageToken } : {}),
      ...(capturedAt ? { capturedAt } : {}),
    },
    version: 'gmail-v1',
  };
}

function parseIds(text?: string): string[] | undefined {
  if (!text) return;
  const ids: unknown = JSON.parse(text);
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string'))
    throw new Error('Invalid Gmail history IDs.');
  return ids;
}
export function parseGmailCursor(
  cursor: MailSyncCursor | undefined,
): GmailCursorValue | undefined {
  const value = cursor?.value;
  return value &&
    typeof value === 'object' &&
    typeof value.historyId === 'string'
    ? {
        historyId: value.historyId,
        pending: parseIds(value.pending),
        removed: parseIds(value.removed),
        pageToken:
          typeof value.pageToken === 'string' ? value.pageToken : undefined,
        capturedAt:
          typeof value.capturedAt === 'string' ? value.capturedAt : undefined,
        recoveryHistoryId:
          typeof value.recoveryHistoryId === 'string'
            ? value.recoveryHistoryId
            : undefined,
        recoveryAfter:
          typeof value.recoveryAfter === 'string'
            ? value.recoveryAfter
            : undefined,
        recoveryPageToken:
          typeof value.recoveryPageToken === 'string'
            ? value.recoveryPageToken
            : undefined,
      }
    : undefined;
}
