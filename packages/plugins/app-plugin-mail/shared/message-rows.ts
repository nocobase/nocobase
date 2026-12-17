import type { MailMessageSummary } from './mail.js';

/** One row of the mail list: a conversation, or a message outside one such as a draft. */
export interface MailMessageListRow {
  /** `{accountId}:conversation:{conversationId}`, or `{accountId}:message:{messageId}` for a row of one message. */
  readonly key: string;
  /** The newest message, read only when every message is, starred, with attachments or a to-do when any is, with every label and the first note. */
  readonly message: MailMessageSummary;
  /** Every message of the row that matches the list's filters, newest first. */
  readonly messages: readonly MailMessageSummary[];
  /** The number of messages in the conversation, as `message.subjectCount`; 1 for a row of one message. */
  readonly subjectCount: number;
}

/**
 * A list row's key: the conversation, or the message for drafts and messages outside a conversation. The server's
 * list query groups by the same rule: a message without a conversation, with an empty one or a draft is a row alone.
 */
export function mailMessageListRowKey(
  message: Pick<
    MailMessageSummary,
    'accountId' | 'conversationId' | 'draft' | 'id'
  >,
): string {
  if (!message.draft && message.conversationId)
    return `${message.accountId}:conversation:${message.conversationId}`;
  return `${message.accountId}:message:${message.id}`;
}

/** The row of the given messages of one conversation, newest first. */
export function mailMessageListRow(
  messages: readonly [MailMessageSummary, ...MailMessageSummary[]],
): MailMessageListRow {
  const [newest] = messages;
  const counts = messages.flatMap((message) =>
    message.subjectCount === undefined ? [] : [message.subjectCount],
  );
  const subjectCount = Math.max(messages.length, ...counts);
  return {
    key: mailMessageListRowKey(newest),
    message: {
      ...newest,
      hasAttachments: messages.some((message) => message.hasAttachments),
      note: messages.find((message) => message.note !== undefined)?.note,
      read: messages.every((message) => message.read),
      starred: messages.some((message) => message.starred),
      todo: messages.some((message) => message.todo),
      labelIds: [...new Set(messages.flatMap((message) => message.labelIds))],
      ...(counts.length > 0 || messages.length > 1 ? { subjectCount } : {}),
    },
    messages,
    subjectCount,
  };
}

/** Groups messages, newest first, into rows in the order each row's newest message comes. */
export function groupMailMessageListRows(
  messages: readonly MailMessageSummary[],
): readonly MailMessageListRow[] {
  const groups = new Map<
    string,
    [MailMessageSummary, ...MailMessageSummary[]]
  >();
  for (const message of messages) {
    const key = mailMessageListRowKey(message);
    const group = groups.get(key);
    if (group) group.push(message);
    else groups.set(key, [message]);
  }
  return [...groups.values()].map(mailMessageListRow);
}
