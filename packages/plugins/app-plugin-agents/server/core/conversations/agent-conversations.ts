/**
 * The conversations people had with one agent, for the agent's page: how many in the last 30 days and with how many
 * people, and the latest ones by title. Only titles: what was said stays with each conversation's owner.
 */
import type { DatabaseConnection } from '@nocobase/db';

import type { AgentConversations } from '../../../shared/agents.js';
import { BUILTIN_ONLINE_AGENT_ID } from '../../../shared/online-agents.js';
import type { People } from '../../kernel/people.js';
import { conversationsRepo } from './conversation.store.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** The latest conversations listed. */
const RECENT = 20;
/** The most conversations of the last 30 days counted one by one; more is shown as at least this many. */
const COUNTED = 5000;

export async function agentConversations(
  conn: DatabaseConnection,
  people: People,
  agentId: string,
  now: Date,
): Promise<AgentConversations> {
  // The built-in assistant's conversations keep the `0` of the one online agent before agents had records.
  const stored = agentId === BUILTIN_ONLINE_AGENT_ID ? '0' : agentId;
  const since = new Date(now.getTime() - 30 * DAY_MS).toISOString();
  const [recent, month] = await Promise.all([
    conversationsRepo(conn).findMany({
      filter: (f) =>
        f.and([
          f.string('agentId').eq(stored),
          f.boolean('showInChatList').isTrue(),
        ]),
      sort: (sort) => [
        sort.field('lastMessageAt').desc(),
        sort.field('id').desc(),
      ],
      limit: RECENT,
    }),
    conversationsRepo(conn).findMany({
      filter: (f) =>
        f.and([
          f.string('agentId').eq(stored),
          f.boolean('showInChatList').isTrue(),
          f.date('createdAt').after(since),
        ]),
      limit: COUNTED,
    }),
  ]);
  const names = await people.names(
    conn,
    recent.map((record) => record.userId),
  );
  return {
    conversations30d: month.length,
    members30d: new Set(month.map((record) => record.userId)).size,
    recent: recent.map((record) => ({
      id: record.id,
      title: record.title,
      userId: record.userId,
      userName: names.get(record.userId) ?? null,
      lastMessageAt: new Date(record.lastMessageAt).toISOString(),
    })),
  };
}
