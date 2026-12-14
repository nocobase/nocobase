import type { MailMessageSummary } from '../mail-client.js';

/** One row of the list: a conversation's newest loaded message, standing for every loaded message of it. */
export interface MailMessageListRow {
  readonly key: string;
  readonly message: MailMessageSummary;
  /** Every message of the conversation on this page, newest first. */
  readonly messages: readonly MailMessageSummary[];
  readonly subjectCount: number;
}

/** A list row's key: the conversation, or the message for drafts and messages outside a conversation. */
export function mailMessageListRowKey(message: MailMessageSummary): string {
  if (!message.draft && message.conversationId)
    return `${message.accountId}:conversation:${message.conversationId}`;
  return `${message.accountId}:message:${message.id}`;
}

/** The list's rows: one per conversation, in the order the newest message of each arrived. */
export function groupMailMessageListRows(
  messages: readonly MailMessageSummary[],
): readonly MailMessageListRow[] {
  const groups = new Map<
    string,
    {
      message: MailMessageSummary;
      messages: MailMessageSummary[];
      subjectCount: number;
    }
  >();
  for (const message of messages) {
    const key = mailMessageListRowKey(message);
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        message,
        messages: [message],
        subjectCount: Math.max(1, message.subjectCount ?? 1),
      });
      continue;
    }
    existing.messages.push(message);
    existing.message = mergeGroupedMessage(existing.message, message);
    existing.subjectCount = Math.max(
      existing.subjectCount,
      existing.messages.length,
      message.subjectCount ?? 1,
    );
  }
  return [...groups].map(([key, group]) => ({ key, ...group }));
}

function mergeGroupedMessage(
  representative: MailMessageSummary,
  message: MailMessageSummary,
): MailMessageSummary {
  return {
    ...representative,
    hasAttachments: representative.hasAttachments || message.hasAttachments,
    note: representative.note ?? message.note,
    read: representative.read && message.read,
    starred: representative.starred || message.starred,
    todo: representative.todo || message.todo,
    labelIds: [...new Set([...representative.labelIds, ...message.labelIds])],
  };
}
