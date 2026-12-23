/**
 * The messages the server refused before writing them ("Not sent"), kept in `sessionStorage` so a reload of the tab
 * still offers to send them again or discard them. Only this tab reads them, and only for the person they belong to.
 * A message whose fate is unknown is never kept: the server may have it, and sending it again could repeat it.
 */
import type { ChatSubmission, SubmissionInput } from './submissions.js';

export const UNSENT_MESSAGES_STORAGE_KEY = 'nocobase:agents-chat-unsent';

/** What `ChatSubmissions.restore()` takes. */
export type UnsentMessage = SubmissionInput & {
  readonly conversationId: string;
  readonly clientId: string;
  readonly createdAt: string;
  readonly error?: unknown;
};

export interface UnsentMessages {
  read(): readonly UnsentMessage[];
  write(records: readonly ChatSubmission[]): void;
}

/** The parts of a refusal the chat words it from; an `Error` itself does not survive JSON. */
function refusal(error: unknown): unknown {
  if (!error || typeof error !== 'object') return undefined;
  const { status, domain, reason, payload } = error as Record<string, unknown>;
  return { status, domain, reason, payload };
}

function isUnsent(value: unknown): value is UnsentMessage {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.conversationId === 'string' &&
    typeof record.clientId === 'string' &&
    typeof record.createdAt === 'string' &&
    typeof record.content === 'string' &&
    typeof record.editorKey === 'string' &&
    Array.isArray(record.attachments)
  );
}

function storageKey(base: string): string {
  return `${UNSENT_MESSAGES_STORAGE_KEY}:${base}`;
}

/** One person's unsent messages in the application at `base`; reading as someone else forgets the previous person's. */
export function unsentMessages(base: string, owner: string): UnsentMessages {
  const key = storageKey(base);
  return {
    read() {
      try {
        const raw = window.sessionStorage.getItem(key);
        if (!raw) return [];
        const stored = JSON.parse(raw) as {
          owner?: unknown;
          messages?: unknown;
        } | null;
        if (stored?.owner === owner && Array.isArray(stored.messages))
          return stored.messages.filter(isUnsent);
      } catch {
        // Unreadable: forgotten below.
      }
      clearUnsentMessages(base);
      return [];
    },
    write(records) {
      const messages = records.flatMap((record): UnsentMessage[] =>
        record.status === 'notSubmitted' && record.conversationId
          ? [
              {
                conversationId: record.conversationId,
                clientId: record.clientId,
                createdAt: record.createdAt,
                content: record.content,
                context: record.context,
                attachments: record.attachments,
                editorKey: record.editorKey,
                // Only a new conversation reads it, and this one exists.
                create: {},
                ...(record.agentId ? { agentId: record.agentId } : {}),
                ...(record.runnerId ? { runnerId: record.runnerId } : {}),
                ...(record.effort !== undefined
                  ? { effort: record.effort }
                  : {}),
                error: refusal(record.error),
              },
            ]
          : [],
      );
      // Emptied first: when the new list does not fit, no message already sent or discarded may come back.
      clearUnsentMessages(base);
      if (!messages.length) return;
      try {
        window.sessionStorage.setItem(key, JSON.stringify({ owner, messages }));
      } catch {
        // Not kept across a reload; it still shows in this visit.
      }
    },
  };
}

/** Forgets every unsent message of the application at `base`, such as when its person signs out. */
export function clearUnsentMessages(base: string): void {
  try {
    window.sessionStorage.removeItem(storageKey(base));
  } catch {
    // Storage may be unavailable.
  }
}

/** Whether a refusal says an attached file cannot be sent any more: an upload not sent within a day is deleted. */
export function attachmentsGone(error: unknown): boolean {
  const { payload } = (error ?? {}) as {
    payload?: { error?: { metadata?: Record<string, unknown> } } | null;
  };
  const metadata = payload?.error?.metadata;
  return metadata?.field === 'attachmentIds' && 'fileId' in metadata;
}
