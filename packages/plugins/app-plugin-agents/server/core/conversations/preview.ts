/**
 * A conversation's preview in the chat page's list (`include=preview`): its newest message with text, on one line of
 * at most `CONVERSATION_PREVIEW_MAX` characters, Markdown marks dropped and anything that looks like a secret replaced
 * by the protocol's patterns. Only the owner's list carries it; a shared snapshot never does.
 */
import { redactPatterns } from '@nocobase/agent-protocol';
import type { DatabaseConnection } from '@nocobase/db';

import { messagesRepo, type ConversationRecord } from './conversation.store.js';

export const CONVERSATION_PREVIEW_MAX = 120;

export function previewText(text: string): string | null {
  const line = redactPatterns(text)
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/[#>*_`~|]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  if (!line) return null;
  return line.length > CONVERSATION_PREVIEW_MAX
    ? `${line.slice(0, CONVERSATION_PREVIEW_MAX - 1)}…`
    : line;
}

export async function conversationPreviews(
  conn: DatabaseConnection,
  records: readonly ConversationRecord[],
): Promise<Map<string, string | null>> {
  const latest = await Promise.all(
    records.map((record) =>
      messagesRepo(conn).findOne({
        filter: (f) =>
          f.and([
            f.string('conversationId').eq(record.id),
            f.text('searchText').notEmpty(),
          ]),
        sort: (s) => s.field('seq').desc(),
      }),
    ),
  );
  return new Map(
    records.map((record, index) => {
      const text = latest[index]?.searchText;
      return [record.id, text ? previewText(text) : null];
    }),
  );
}
