/**
 * What an agent answering through a model service did over a period, for its page's "Conversations and usage" tab: how
 * many conversations it had and with how many people (the conversation store keeps them all under one agent id, `0`,
 * told apart by the agent each started with), the tokens its turns used since they were recorded per agent, their cost
 * at the current prices, and, for who manages agents, the latest conversations by title only.
 */
import type { DatabaseConnection } from '@nocobase/db';

import {
  ONLINE_AGENT_ID,
  type OnlineAgentActivity,
} from '../../shared/online-agents.js';
import { ONLINE_TOOL, priceFor, type PriceBook } from '../../shared/reports.js';
import { costOf } from '../core/reports/prices.js';
import type { People } from '../kernel/people.js';
import { jsonObject } from '../kernel/values.js';

/** The agent id the conversation store keeps for every conversation answered through a model service. */
const ONLINE_CONVERSATIONS = '0';

/** At most this many conversations are read for one period; past it the counts say they stop there (`capped`). */
export const ACTIVITY_SCAN_LIMIT = 5000;

export type { OnlineAgentActivity };
/** The latest conversations listed. */
export const ACTIVITY_RECENT = 10;

const count = (value: unknown): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
};

export async function onlineAgentActivity(
  conn: DatabaseConnection,
  people: People,
  agentId: string,
  range: {
    readonly from: string;
    readonly to: string;
    readonly start: Date;
    readonly end: Date;
  },
  book: PriceBook,
  withRecent: boolean,
): Promise<OnlineAgentActivity> {
  const records = await conn
    .repository<{
      readonly id: string;
      readonly userId: string;
      readonly title: string | null;
      readonly metadata: unknown;
      readonly lastMessageAt: string | Date;
    }>('agConversations')
    .findMany({
      filter: (f) =>
        f.and([
          f.string('agentId').eq(ONLINE_CONVERSATIONS),
          f.date('lastMessageAt').notBefore(range.start),
          f.date('lastMessageAt').before(range.end),
        ]),
      select: (s) =>
        s.fields('id', 'userId', 'title', 'metadata', 'lastMessageAt'),
      sort: (sort) => [
        sort.field('lastMessageAt').desc(),
        sort.field('id').desc(),
      ],
      limit: ACTIVITY_SCAN_LIMIT + 1,
    });
  const capped = records.length > ACTIVITY_SCAN_LIMIT;
  const mine = records.slice(0, ACTIVITY_SCAN_LIMIT).filter((record) => {
    const started = jsonObject(record.metadata).apiAgentId;
    return (
      (typeof started === 'string' ? started : ONLINE_AGENT_ID) === agentId
    );
  });

  const groups = await conn.query
    .selectFrom('agModelUsage')
    .select((eb) => [
      'modelService',
      'model',
      eb.fn.sum('inputTokens').as('inputTokens'),
      eb.fn.sum('outputTokens').as('outputTokens'),
      eb.fn.sum('cacheReadTokens').as('cacheReadTokens'),
      eb.fn.sum('cacheWriteTokens').as('cacheWriteTokens'),
    ])
    .where('agentId', '=', agentId)
    .where('createdAt', '>=', range.start)
    .where('createdAt', '<', range.end)
    .groupBy(['modelService', 'model'])
    .execute<Record<string, unknown>>();
  let inputTokens = 0;
  let outputTokens = 0;
  const cost: Record<string, number> = {};
  for (const group of groups) {
    const input = count(group.inputTokens);
    const output = count(group.outputTokens);
    const cacheRead = count(group.cacheReadTokens);
    const cacheWrite = count(group.cacheWriteTokens);
    inputTokens += input;
    outputTokens += output;
    const price = priceFor(book, {
      tool: ONLINE_TOOL,
      modelService: String(group.modelService),
      model: String(group.model),
    });
    if (price)
      cost[price.currency] =
        (cost[price.currency] ?? 0) +
        costOf(price, {
          inputTokens: Math.max(0, input - cacheRead - cacheWrite),
          outputTokens: output,
          cacheReadTokens: cacheRead,
          cacheWriteTokens: cacheWrite,
        });
  }

  const latest = withRecent ? mine.slice(0, ACTIVITY_RECENT) : [];
  const names =
    latest.length > 0
      ? await people.names(
          conn,
          latest.map((record) => record.userId),
        )
      : new Map<string, string>();
  return {
    from: range.from,
    to: range.to,
    conversations: mine.length,
    members: new Set(mine.map((record) => record.userId)).size,
    capped,
    inputTokens,
    outputTokens,
    cost: Object.keys(cost).length > 0 ? cost : null,
    ...(withRecent
      ? {
          recent: latest.map((record) => ({
            id: record.id,
            title: record.title,
            userId: record.userId,
            userName: names.get(record.userId) ?? null,
            lastMessageAt: new Date(record.lastMessageAt).toISOString(),
          })),
        }
      : {}),
  };
}
