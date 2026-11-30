import {
  priceFor,
  sourceLabel,
  type Costs,
  type ModelPrice,
  type PriceBook,
  type UsageGroupBy,
  type UsagePoint,
  type UsageRow,
  type UsageSeriesPoint,
} from '../../../shared/reports.js';
import { costOf } from './prices.js';
import type { RunBucket, SourceBucket, TokenBucket } from './usage-query.js';

interface TokenTotals {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  reasoningTokens: number;
  readonly cost: Map<string, number>;
}

function tokenTotals(): TokenTotals {
  return {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    cost: new Map(),
  };
}

function addTokens(
  acc: TokenTotals,
  row: TokenBucket,
  price: ModelPrice | null,
): void {
  const counts = {
    inputTokens: Number(row.inputTokens),
    outputTokens: Number(row.outputTokens),
    cacheReadTokens: Number(row.cacheReadTokens),
    cacheWriteTokens: Number(row.cacheWriteTokens),
    reasoningTokens: Number(row.reasoningTokens),
  };
  acc.inputTokens += counts.inputTokens;
  acc.outputTokens += counts.outputTokens;
  acc.cacheReadTokens += counts.cacheReadTokens;
  acc.cacheWriteTokens += counts.cacheWriteTokens;
  acc.reasoningTokens += counts.reasoningTokens;
  if (price)
    acc.cost.set(
      price.currency,
      (acc.cost.get(price.currency) ?? 0) + costOf(price, counts),
    );
}

/** Amounts rounded to a millionth, or null when nothing was priced. */
export function costs(amounts: ReadonlyMap<string, number>): Costs | null {
  if (amounts.size === 0) return null;
  return Object.fromEntries(
    [...amounts].map(([currency, value]) => [
      currency,
      Math.round(value * 1e6) / 1e6,
    ]),
  );
}

const tokensAndCost = (acc: TokenTotals): Omit<UsageSeriesPoint, 'key'> => ({
  inputTokens: acc.inputTokens,
  outputTokens: acc.outputTokens,
  cacheReadTokens: acc.cacheReadTokens,
  cacheWriteTokens: acc.cacheWriteTokens,
  cost: costs(acc.cost),
});

/** The first cost of a row, for ordering (rows of one currency compare as expected). */
const firstCost = (row: UsageRow): number =>
  row.cost ? (Object.values(row.cost)[0] ?? 0) : -1;

const tokensOf = (row: UsageRow): number =>
  row.inputTokens +
  row.outputTokens +
  row.cacheReadTokens +
  row.cacheWriteTokens;

const sourceKey = (row: SourceBucket): string =>
  JSON.stringify([row.tool, row.modelService, row.model]);

interface BucketPrices {
  readonly of: (row: SourceBucket) => ModelPrice | null;
  readonly unpriced: readonly SourceBucket[];
  readonly allUnpriced: boolean;
  readonly unpricedModels: string[];
}

export function priceBuckets(
  rows: readonly TokenBucket[],
  book: PriceBook,
): BucketPrices {
  const prices = new Map<string, ModelPrice | null>();
  const byLabel = new Map<string, ModelPrice | null>();
  const unpriced: SourceBucket[] = [];
  const unpricedModels = new Set<string>();
  for (const { tool, modelService, model } of rows) {
    const source = { tool, modelService, model };
    const key = sourceKey(source);
    if (prices.has(key)) continue;
    const label = sourceLabel(source);
    // Legacy prices are resolved by the first appearance of a display source.
    if (!byLabel.has(label)) byLabel.set(label, priceFor(book, source));
    const price = byLabel.get(label) ?? null;
    prices.set(key, price);
    if (price) continue;
    unpriced.push(source);
    unpricedModels.add(model ? label : '');
  }
  return {
    of: (row: SourceBucket) => prices.get(sourceKey(row)) ?? null,
    unpriced,
    allUnpriced: unpriced.length === prices.size,
    unpricedModels: [...unpricedModels].sort(),
  };
}

interface RunTotals {
  runs: number;
  durationMs: number;
}

function runTotals(
  rows: readonly RunBucket[],
  keyOf: (row: RunBucket) => string,
): Map<string, RunTotals> {
  const totals = new Map<string, RunTotals>();
  const seen = new Map<string, Set<string>>();
  for (const row of rows) {
    const key = keyOf(row);
    if (row.runId !== undefined) {
      const identities = seen.get(key) ?? new Set<string>();
      if (identities.has(row.runId)) continue;
      identities.add(row.runId);
      seen.set(key, identities);
    }
    const total = totals.get(key) ?? { runs: 0, durationMs: 0 };
    total.runs += Number(row.runs ?? 1);
    total.durationMs += Number(row.durationMs ?? 0);
    totals.set(key, total);
  }
  return totals;
}

function totalsFor(map: Map<string, TokenTotals>, key: string): TokenTotals {
  const found = map.get(key);
  if (found) return found;
  const entry = tokenTotals();
  map.set(key, entry);
  return entry;
}

interface AggregatedUsage {
  readonly rows: UsageRow[];
  readonly daily: UsagePoint[];
  readonly totals: UsageRow;
  readonly unpricedModels: string[];
}

/** Price and merge the database buckets once their subject visibility and group keys are known. */
export function aggregateUsage(options: {
  readonly groupBy: UsageGroupBy;
  readonly tokens: readonly TokenBucket[];
  readonly daily: readonly TokenBucket[];
  readonly runs: readonly RunBucket[];
  readonly totalRuns: readonly RunBucket[];
  readonly unpriced: readonly RunBucket[];
  readonly totalUnpriced: readonly RunBucket[];
  readonly price: BucketPrices;
  readonly keyOf: (row: TokenBucket | RunBucket) => string;
  readonly series: boolean;
  /** The failed runs by group and in all, for `UsageRow.failedRuns`; absent to leave it out. */
  readonly failed?: readonly RunBucket[];
  readonly totalFailed?: readonly RunBucket[];
  /** The runs by day, for `UsagePoint.runs`; absent to leave it out. */
  readonly dayRuns?: readonly RunBucket[];
}): AggregatedUsage {
  const groups = new Map<string, TokenTotals>();
  const days = new Map<string, TokenTotals>();
  const dayGroups = new Map<string, Map<string, TokenTotals>>();
  const total = tokenTotals();
  for (const row of options.tokens) {
    const key = options.keyOf(row);
    const price = options.price.of(row);
    addTokens(totalsFor(groups, key), row, price);
    addTokens(total, row, price);
    if (options.series && row.day) {
      const byKey = dayGroups.get(row.day) ?? new Map<string, TokenTotals>();
      dayGroups.set(row.day, byKey);
      addTokens(totalsFor(byKey, key), row, price);
    }
  }
  for (const row of options.daily) {
    if (row.day)
      addTokens(totalsFor(days, row.day), row, options.price.of(row));
  }

  const runs = runTotals(options.runs, options.keyOf);
  const unpriced = runTotals(options.unpriced, options.keyOf);
  const totalRuns = runTotals(options.totalRuns, () => 'total');
  const totalUnpriced = runTotals(options.totalUnpriced, () => 'total');
  const failed = options.failed
    ? runTotals(options.failed, options.keyOf)
    : null;
  const totalFailed = options.totalFailed
    ? runTotals(options.totalFailed, () => 'total')
    : null;
  const dayRuns = options.dayRuns
    ? runTotals(options.dayRuns, (row) => row.day ?? '')
    : null;
  const rowOf = (
    key: string,
    tokens: TokenTotals,
    runCount: ReturnType<typeof runTotals>,
    unpricedCount: ReturnType<typeof runTotals>,
    failedCount: ReturnType<typeof runTotals> | null,
  ): UsageRow => {
    const count = runCount.get(key);
    return {
      ...(failedCount ? { failedRuns: failedCount.get(key)?.runs ?? 0 } : {}),
      key,
      name: null,
      ...tokensAndCost(tokens),
      reasoningTokens: tokens.reasoningTokens,
      runs: count?.runs ?? 0,
      durationMs: count?.durationMs ?? 0,
      pricedRuns: options.price.allUnpriced
        ? 0
        : (count?.runs ?? 0) - (unpricedCount.get(key)?.runs ?? 0),
    };
  };
  const rows = [...groups].map(([key, tokens]) =>
    rowOf(key, tokens, runs, unpriced, failed),
  );
  rows.sort((a, b) =>
    options.groupBy === 'day'
      ? a.key.localeCompare(b.key)
      : firstCost(b) - firstCost(a) || tokensOf(b) - tokensOf(a),
  );
  const daily = [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, acc]): UsagePoint => {
      const point = {
        day,
        ...tokensAndCost(acc),
        ...(dayRuns ? { runs: dayRuns.get(day)?.runs ?? 0 } : {}),
      };
      if (!options.series) return point;
      const byKey = dayGroups.get(day)!;
      return {
        ...point,
        series: rows.flatMap((row) => {
          const tokens = byKey.get(row.key);
          return tokens ? [{ key: row.key, ...tokensAndCost(tokens) }] : [];
        }),
      };
    });
  return {
    rows,
    daily,
    totals: rowOf('total', total, totalRuns, totalUnpriced, totalFailed),
    unpricedModels: options.price.unpricedModels,
  };
}
