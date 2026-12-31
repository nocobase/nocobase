import { resolveAppUrl } from '@nocobase/app-client';
import { uploadedImageContentId } from '../../shared/inline-images.js';
import type { MailComposeInput, MailBulkComposeInput } from '../mail-client.js';
export type PendingDelivery =
  | {
      readonly accountId: string;
      readonly mode: 'normal';
      readonly input: MailComposeInput;
    }
  | {
      readonly accountId: string;
      readonly mode: 'bulk';
      readonly input: MailBulkComposeInput;
    };
const PREFIX = 'nocobase:mail:pending-delivery:v1:';
/** How long a delivery whose outcome stayed unknown keeps its draft out of the list; synchronization settles it by then. */
const PENDING_DELIVERY_TTL_MS = 7 * 24 * 60 * 60 * 1_000;

/**
 * Remembers a delivery about to be submitted, so its draft stays out of the list until it is known to be sent. Records
 * older than a week are removed first. A browser that cannot store it, such as one whose storage is full, still sends.
 */
export function writePendingDelivery(
  delivery: PendingDelivery,
  now: number = Date.now(),
): void {
  try {
    removeExpiredPendingDeliveries(now);
    window.localStorage.setItem(
      `${PREFIX}${delivery.accountId}:${delivery.input.idempotencyKey}`,
      JSON.stringify({ ...delivery, savedAt: now }),
    );
  } catch {
    /* Only hiding the submitted draft until the next synchronization depends on this record. */
  }
}

/** Removes the records of deliveries submitted more than a week ago, and those that do not say when. */
function removeExpiredPendingDeliveries(now: number): void {
  const expired: string[] = [];
  for (let index = 0; index < window.localStorage.length; index++) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith(PREFIX)) continue;
    let savedAt: unknown;
    try {
      savedAt = (
        JSON.parse(window.localStorage.getItem(key) ?? 'null') as {
          savedAt?: unknown;
        } | null
      )?.savedAt;
    } catch {
      /* An unreadable record has expired too. */
    }
    if (typeof savedAt !== 'number' || now - savedAt > PENDING_DELIVERY_TTL_MS)
      expired.push(key);
  }
  for (const key of expired) window.localStorage.removeItem(key);
}
export function clearPendingDelivery(accountId: string, key: string): void {
  try {
    window.localStorage.removeItem(`${PREFIX}${accountId}:${key}`);
  } catch {
    /* A replay uses the same idempotency key. */
  }
}
/** The deliveries still pending for these accounts; expired records are removed first, so they never hide a draft. */
export function readPendingDeliveries(
  accountIds: readonly string[],
  now: number = Date.now(),
): readonly PendingDelivery[] {
  const items: PendingDelivery[] = [];
  try {
    removeExpiredPendingDeliveries(now);
    for (let index = 0; index < window.localStorage.length; index++) {
      const key = window.localStorage.key(index);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const value: unknown = JSON.parse(
          window.localStorage.getItem(key) ?? 'null',
        );
        if (
          !value ||
          typeof value !== 'object' ||
          !('accountId' in value) ||
          typeof value.accountId !== 'string' ||
          !accountIds.includes(value.accountId) ||
          !('mode' in value) ||
          !['normal', 'bulk'].includes(String(value.mode)) ||
          !('input' in value) ||
          !value.input ||
          typeof value.input !== 'object' ||
          !('idempotencyKey' in value.input) ||
          typeof value.input.idempotencyKey !== 'string'
        )
          continue;
        const { accountId, mode, input } = value as PendingDelivery;
        items.push({ accountId, mode, input } as PendingDelivery);
      } catch {
        /* Ignore invalid browser records. */
      }
    }
  } catch {
    /* Storage can be unavailable in a restricted browser. */
  }
  return items;
}

export function withoutSubmittedDrafts<
  T extends {
    readonly id: string;
    readonly accountId: string;
    readonly draft: boolean;
    readonly providerMessageId: string;
  },
>(messages: readonly T[]): readonly T[] {
  const pending = readPendingDeliveries([
    ...new Set(messages.map((message) => message.accountId)),
  ]);
  return messages.filter(
    (message) =>
      !message.draft ||
      !pending.some(
        (item) =>
          item.accountId === message.accountId &&
          ((item.mode === 'normal'
            ? item.input.draftMessageId
            : item.input.sourceDraftMessageId) === message.id ||
            (item.input.draftKey &&
              message.providerMessageId ===
                `local-draft:${item.input.draftKey}`)),
      ),
  );
}

/** Outgoing snapshots own uploads independently of removed draft messages. */
export function outgoingMailHtml(
  html: string,
  attachmentIds: readonly string[] = [],
  contentIds: Readonly<Record<string, string>> = {},
): string {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const normalize = (value: string): string =>
    value.replace(/^cid:/iu, '').replace(/^<|>$/gu, '').toLowerCase();
  const uploads = new Map(
    attachmentIds.map((id) => [
      normalize(contentIds[id] ?? uploadedImageContentId(id)),
      id,
    ]),
  );
  for (const image of document.querySelectorAll('img[src]')) {
    const src = image.getAttribute('src') ?? '';
    if (!/^cid:/iu.test(src)) continue;
    const id = uploads.get(normalize(src));
    if (id)
      image.setAttribute(
        'src',
        resolveAppUrl(`/api/mail/attachments/${encodeURIComponent(id)}`),
      );
  }
  return document.documentElement.outerHTML;
}
