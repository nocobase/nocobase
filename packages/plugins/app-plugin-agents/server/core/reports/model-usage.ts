/**
 * What model calls outside any run used (`agModelUsage`): the application's own model calls through the gateway
 * (embeddings, reranking, utility texts). Chat Agent turns are runs (`core/runs/online-turns.ts`); the turns recorded
 * here before that (`source` `agents.online…`) are reported apart, as they name no agent, person or conversation. The
 * report groups them by purpose, caller and model, at the service's model prices (`tool` `online`).
 */
import type { DatabaseConnection } from '@nocobase/db';

import {
  ONLINE_TOOL,
  isLegacyChatSource,
  priceFor,
  type Costs,
  type ModelUsageDay,
  type ModelUsagePurpose,
  type ModelUsageReport,
  type ModelUsageRow,
  type PriceBook,
} from '../../../shared/reports.js';
import type { Clock } from '../../kernel/clock.js';
import type { IdSource } from '../../kernel/ids.js';
import type { TxRunner } from '../../kernel/tx.js';
import { costOf } from './prices.js';
import { costs } from './usage.js';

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
}

export interface ModelUsageRecorder {
  record(entry: ModelUsageEntry): Promise<void>;
}

interface ModelUsageRecord extends ModelUsageEntry {
  readonly id: string;
  /** The UTC day of `createdAt`. */
  readonly day: string | null;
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
            day: deps.clock.now().toISOString().slice(0, 10),
            createdAt: deps.clock.now().toISOString(),
          },
        });
    },
  };
}

const DAY_MS = 24 * 3600 * 1000;

/**
 * The use recorded in `[start, end)` with its cost at the current prices: the application's own calls by purpose,
 * caller and model and day by day, and the Chat Agent turns recorded before they became runs, by caller and model.
 */
export async function modelUsageReport(
  conn: DatabaseConnection,
  range: { readonly start: Date; readonly end: Date },
  book: PriceBook,
): Promise<Omit<ModelUsageReport, 'from' | 'to'>> {
  // Summed in the database: one row per purpose, caller, model and day however many calls were made.
  const groups = await conn.query
    .selectFrom(TABLE)
    .select((eb) => [
      'purpose',
      'source',
      'modelService',
      'model',
      'day',
      eb.fn.countAll().as('calls'),
      eb.fn.sum('units').as('units'),
      eb.fn.sum('inputTokens').as('inputTokens'),
      eb.fn.sum('outputTokens').as('outputTokens'),
      eb.fn.sum('cacheReadTokens').as('cacheReadTokens'),
      eb.fn.sum('cacheWriteTokens').as('cacheWriteTokens'),
    ])
    .where('createdAt', '>=', range.start)
    .where('createdAt', '<', range.end)
    .groupBy(['purpose', 'source', 'modelService', 'model', 'day'])
    .execute<Record<string, unknown>>();
  const rows = new Map<string, ModelUsageRow & { cost: Costs | null }>();
  const legacy = new Map<string, ModelUsageRow & { cost: Costs | null }>();
  const days = new Map<string, ModelUsageDay>();
  for (let at = range.start.getTime(); at < range.end.getTime(); at += DAY_MS) {
    const day = new Date(at).toISOString().slice(0, 10);
    days.set(day, {
      day,
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
      cost: null,
    });
  }
  const add = (a: Costs | null, b: Costs | null): Costs | null => {
    if (!a || !b) return a ?? b;
    const sum = new Map(Object.entries(a));
    for (const [currency, value] of Object.entries(b))
      sum.set(currency, (sum.get(currency) ?? 0) + value);
    return costs(sum);
  };
  for (const group of groups) {
    const purpose = String(group.purpose) as ModelUsagePurpose;
    const source = String(group.source);
    const modelService = String(group.modelService);
    const model = String(group.model);
    const inputTokens = count(group.inputTokens);
    const outputTokens = count(group.outputTokens);
    const cacheReadTokens = count(group.cacheReadTokens);
    const cacheWriteTokens = count(group.cacheWriteTokens);
    // Prices are per token, so the calls' summed tokens cost what the calls cost one by one.
    const price = priceFor(book, { tool: ONLINE_TOOL, modelService, model });
    const cost: Costs | null = price
      ? costs(
          new Map([
            [
              price.currency,
              costOf(price, {
                inputTokens: Math.max(
                  0,
                  inputTokens - cacheReadTokens - cacheWriteTokens,
                ),
                outputTokens,
                cacheReadTokens,
                cacheWriteTokens,
              }),
            ],
          ]),
        )
      : null;
    const chat = isLegacyChatSource(source);
    const target = chat ? legacy : rows;
    const key = JSON.stringify([purpose, source, modelService, model]);
    const row = target.get(key);
    const calls = count(group.calls);
    const units = count(group.units);
    target.set(key, {
      purpose,
      source,
      modelService,
      model,
      calls: (row?.calls ?? 0) + calls,
      units: (row?.units ?? 0) + units,
      inputTokens: (row?.inputTokens ?? 0) + inputTokens,
      outputTokens: (row?.outputTokens ?? 0) + outputTokens,
      cost: row ? add(row.cost, cost) : cost,
    });
    const day = typeof group.day === 'string' ? days.get(group.day) : undefined;
    if (chat || !day) continue;
    days.set(day.day, {
      day: day.day,
      calls: day.calls + calls,
      inputTokens: day.inputTokens + inputTokens,
      outputTokens: day.outputTokens + outputTokens,
      cost: add(day.cost, cost),
    });
  }
  const sorted = (map: Map<string, ModelUsageRow>) =>
    [...map.values()].sort(
      (a, b) =>
        a.purpose.localeCompare(b.purpose) ||
        a.source.localeCompare(b.source) ||
        a.modelService.localeCompare(b.modelService) ||
        a.model.localeCompare(b.model),
    );
  return {
    rows: sorted(rows),
    daily: [...days.values()],
    legacyChat: sorted(legacy),
  };
}
