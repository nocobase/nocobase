/**
 * What model calls outside any run used (`agModelUsage`): gateway calls and native online agent turns.
 * The report groups them by purpose, caller and model, at the service's model prices (`tool` `online`).
 */
import type { DatabaseConnection } from '@nocobase/db';

import {
  ONLINE_TOOL,
  priceFor,
  type ModelUsagePurpose,
  type ModelUsageRow,
  type PriceBook,
  type UsageGroupBy,
} from '../../../shared/reports.js';
import type { Clock } from '../../kernel/clock.js';
import type { IdSource } from '../../kernel/ids.js';
import type { TxRunner } from '../../kernel/tx.js';
import { costOf } from './prices.js';
import type { TokenBucket } from './usage-query.js';

const TABLE = 'agModelUsage';

/** One model call outside a run. */
export interface ModelUsageEntry {
  readonly purpose: ModelUsagePurpose;
  readonly source: string;
  readonly modelService: string;
  readonly model: string;
  /** Total input, including cache reads and writes. */
  readonly inputTokens: number;
  /** Total output, including reasoning. */
  readonly outputTokens: number;
  readonly cacheReadTokens?: number;
  readonly cacheWriteTokens?: number;
  readonly reasoningTokens?: number;
  readonly units: number;
  /** The online agent a conversation turn was for; absent for other calls. */
  readonly agentId?: string | null;
  /** The person who talked to it. */
  readonly userId?: string | null;
}

export interface ModelUsageRecorder {
  record(entry: ModelUsageEntry): Promise<void>;
}

interface ModelUsageRecord extends ModelUsageEntry {
  readonly id: string;
  readonly createdAt: string | Date;
}

const count = (value: unknown): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
};

export function createModelUsageRecorder(deps: {
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
}): ModelUsageRecorder {
  return {
    async record(entry) {
      const createdAt = deps.clock.now().toISOString();
      await deps.tx
        .read()
        .repository<ModelUsageRecord>(TABLE)
        .createOne({
          values: {
            id: deps.ids.next(),
            purpose: entry.purpose,
            source: entry.source.slice(0, 64),
            modelService: entry.modelService,
            model: entry.model.slice(0, 200),
            inputTokens: count(entry.inputTokens),
            outputTokens: count(entry.outputTokens),
            cacheReadTokens: count(entry.cacheReadTokens),
            cacheWriteTokens: count(entry.cacheWriteTokens),
            reasoningTokens: count(entry.reasoningTokens),
            units: count(entry.units),
            ...(entry.agentId
              ? {
                  agentId: entry.agentId.slice(0, 64),
                  userId: entry.userId
                    ? String(entry.userId).slice(0, 64)
                    : null,
                  day: createdAt.slice(0, 10),
                }
              : {}),
            createdAt,
          },
        });
    },
  };
}

/** The use recorded in `[start, end)`, one row per purpose, caller and model, with its cost at the current prices. */
export async function modelUsageRows(
  conn: DatabaseConnection,
  range: { readonly start: Date; readonly end: Date },
  book: PriceBook,
  options: { readonly unattributed?: boolean } = {},
): Promise<ModelUsageRow[]> {
  // Summed in the database: one row per purpose, caller and model however many calls were made.
  let query = conn.query.selectFrom(TABLE);
  if (options.unattributed) query = query.where('agentId', 'is', null);
  const groups = await query
    .select((eb) => [
      'purpose',
      'source',
      'modelService',
      'model',
      eb.fn.countAll().as('calls'),
      eb.fn.sum('units').as('units'),
      eb.fn.sum('inputTokens').as('inputTokens'),
      eb.fn.sum('outputTokens').as('outputTokens'),
      eb.fn.sum('cacheReadTokens').as('cacheReadTokens'),
      eb.fn.sum('cacheWriteTokens').as('cacheWriteTokens'),
    ])
    .where('createdAt', '>=', range.start)
    .where('createdAt', '<', range.end)
    .groupBy(['purpose', 'source', 'modelService', 'model'])
    .execute<Record<string, unknown>>();
  const rows = groups.map((group): ModelUsageRow => {
    const modelService = String(group.modelService);
    const model = String(group.model);
    const inputTokens = count(group.inputTokens);
    const outputTokens = count(group.outputTokens);
    const cacheReadTokens = count(group.cacheReadTokens);
    const cacheWriteTokens = count(group.cacheWriteTokens);
    // Prices are per token, so the calls' summed tokens cost what the calls cost one by one.
    const price = priceFor(book, { tool: ONLINE_TOOL, modelService, model });
    return {
      purpose: String(group.purpose) as ModelUsagePurpose,
      source: String(group.source),
      modelService,
      model,
      calls: count(group.calls),
      units: count(group.units),
      inputTokens,
      outputTokens,
      cost: price
        ? {
            [price.currency]: costOf(price, {
              inputTokens: Math.max(
                0,
                inputTokens - cacheReadTokens - cacheWriteTokens,
              ),
              outputTokens,
              cacheReadTokens,
              cacheWriteTokens,
            }),
          }
        : null,
    };
  });
  return rows.sort(
    (a, b) =>
      a.purpose.localeCompare(b.purpose) ||
      a.source.localeCompare(b.source) ||
      a.modelService.localeCompare(b.modelService) ||
      a.model.localeCompare(b.model),
  );
}

/** Where a conversation turn is counted in a usage report grouped by `groupBy`. */
const CONVERSATION_DIMENSIONS: Partial<Record<UsageGroupBy, string>> = {
  agent: 'agentId',
  person: 'userId',
  model: 'model',
  day: 'day',
};

/** The conversation turns of a usage report, summed as the report sums run usage. */
export interface ConversationUsage {
  /** Token buckets (`tool` `online`), by the grouping's key (`dimension`) and, when asked, the day. */
  readonly tokens: TokenBucket[];
  /** The first day a turn was recorded with its agent, or null. */
  readonly since: string | null;
}

/**
 * Online agents' conversation turns recorded with their agent in `[start, end)`, as usage buckets: one per key of
 * `groupBy` (an agent, a person, a model or a day; the tool and the type are `online`; turns are on no subject), model
 * service and model, and day when `byDay`. `records` is the number of turns, each counted as a run.
 */
export async function conversationUsage(
  conn: DatabaseConnection,
  range: { readonly start: Date; readonly end: Date },
  options: {
    readonly groupBy: UsageGroupBy | null;
    readonly byDay: boolean;
    readonly agentId?: string;
    readonly userId?: string;
  },
): Promise<ConversationUsage> {
  let query = conn.query
    .selectFrom(TABLE)
    .where('agentId', 'is not', null)
    .where('purpose', '=', 'text')
    .where('createdAt', '>=', range.start)
    .where('createdAt', '<', range.end);
  if (options.agentId) query = query.where('agentId', '=', options.agentId);
  if (options.userId) query = query.where('userId', '=', options.userId);
  const columns = ['modelService', 'model'];
  const dimension = options.groupBy
    ? CONVERSATION_DIMENSIONS[options.groupBy]
    : undefined;
  if (dimension) {
    query = query.select(`${dimension} as dimension`);
    columns.push(dimension);
  }
  if (options.byDay || options.groupBy === 'day') {
    query = query.select('day');
    columns.push('day');
  }
  const [groups, first] = await Promise.all([
    query
      .select(['modelService', 'model'])
      .select(({ fn }) => [
        fn.countAll().as('records'),
        fn.min('id').as('firstId'),
        fn.sum('inputTokens').as('inputTokens'),
        fn.sum('outputTokens').as('outputTokens'),
        fn.sum('cacheReadTokens').as('cacheReadTokens'),
        fn.sum('cacheWriteTokens').as('cacheWriteTokens'),
        fn.sum('reasoningTokens').as('reasoningTokens'),
      ])
      .groupBy([...new Set(columns)])
      .execute<Record<string, unknown>>(),
    conn.query
      .selectFrom(TABLE)
      .where('agentId', 'is not', null)
      .select(({ fn }) => [fn.min('day').as('day')])
      .execute<{ day: string | null }>(),
  ]);
  const constant =
    options.groupBy === 'tool' || options.groupBy === 'type'
      ? ONLINE_TOOL
      : undefined;
  const tokens = groups.map((group): TokenBucket => {
    const cacheReadTokens = count(group.cacheReadTokens);
    const cacheWriteTokens = count(group.cacheWriteTokens);
    return {
      tool: ONLINE_TOOL,
      modelService: String(group.modelService),
      model: String(group.model),
      dimension:
        constant ??
        (dimension ? ((group.dimension as string | null) ?? '') : null),
      ...(options.byDay || options.groupBy === 'day'
        ? { day: (group.day as string | null) ?? null }
        : {}),
      records: count(group.records),
      firstId: String(group.firstId),
      // A turn's input counts its cache reads and writes; a run's does not.
      inputTokens: Math.max(
        0,
        count(group.inputTokens) - cacheReadTokens - cacheWriteTokens,
      ),
      outputTokens: count(group.outputTokens),
      cacheReadTokens,
      cacheWriteTokens,
      reasoningTokens: count(group.reasoningTokens),
    };
  });
  return { tokens, since: first[0]?.day ?? null };
}
