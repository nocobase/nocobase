/**
 * Agent management › Usage › Prices without React: what is priced, and the price table as it is edited one row at a time. A
 * price belongs to a source and a model (`@nocobase/app-plugin-agents/shared/reports`): a model service's model to that
 * service, so (service, model); a coding tool's to the tool, so (tool, model). Every change is made against the
 * table's `revision`, so a change made from an older table is refused rather than dropping someone else's price.
 */
import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';
import {
  DEFAULT_CURRENCY,
  ONLINE_TOOL,
  type ModelPrice,
  type ModelPriceInput,
  type OnlinePricedModel,
  type PricedModelKind,
  type PricesAnswer,
  type PricesInput,
} from '../../../../shared/reports.js';

export { AGENT_TOOLS, type AgentTool };

/** A price's source and model. */
export interface PriceKey {
  readonly tool: string;
  readonly modelService: string | null;
  readonly model: string;
}

/** What a price says: an amount per million tokens of each kind, its currency and a note. */
export interface PriceValues {
  readonly inputPerM: number;
  readonly outputPerM: number;
  readonly cacheReadPerM: number;
  readonly cacheWritePerM: number;
  readonly currency: string;
  readonly note: string | null;
}

export const onlineKey = (modelService: string, model: string): PriceKey => ({
  tool: ONLINE_TOOL,
  modelService,
  model,
});

export const toolKey = (tool: AgentTool, model: string): PriceKey => ({
  tool,
  modelService: null,
  model,
});

function sameKey(price: PriceKey, key: PriceKey): boolean {
  return (
    price.tool === key.tool &&
    (price.modelService ?? null) === key.modelService &&
    price.model.trim().toLowerCase() === key.model.trim().toLowerCase()
  );
}

/** The price saved for exactly this source and model, or null. */
export function exactPrice(
  prices: readonly ModelPrice[],
  key: PriceKey,
): ModelPrice | null {
  return prices.find((price) => sameKey(price, key)) ?? null;
}

function inputOf(price: ModelPrice): ModelPriceInput {
  return {
    tool: price.tool,
    modelService: price.modelService,
    model: price.model,
    inputPerM: price.inputPerM,
    outputPerM: price.outputPerM,
    cacheReadPerM: price.cacheReadPerM,
    cacheWritePerM: price.cacheWritePerM,
    currency: price.currency,
    note: price.note,
  };
}

/** Whether two reads of one price are the same version: both absent, or the same row as last saved. */
export function samePrice(
  a: ModelPrice | null | undefined,
  b: ModelPrice | null | undefined,
): boolean {
  return (
    (a?.id ?? null) === (b?.id ?? null) &&
    (a?.updatedAt ?? null) === (b?.updatedAt ?? null)
  );
}

/** A price changed since the dialog read it: the change would overwrite someone else's. */
export class PriceChangedError extends Error {
  public constructor() {
    super('The price changed since it was read.');
    this.name = 'PriceChangedError';
  }
}

/**
 * Refuses a change of the price `key` unless it is still the one the editor read (`base`): the table's revision lets
 * another row's change merge, but never a stale draft of the same row.
 */
export function assertUnchanged(
  latest: PricesAnswer,
  key: PriceKey,
  base: ModelPrice | null,
): void {
  if (!samePrice(exactPrice(latest.items, key), base))
    throw new PriceChangedError();
}

/** The table with one row set to `values`, or the row added; the other rows and the subscriptions stay as they are. */
export function withPrice(
  answer: PricesAnswer,
  key: PriceKey,
  values: PriceValues,
): PricesInput {
  let found = false;
  const prices = answer.items.map((price) => {
    if (!sameKey(price, key)) return inputOf(price);
    found = true;
    return { ...inputOf(price), ...values };
  });
  if (!found)
    prices.push({
      tool: key.tool,
      modelService: key.modelService,
      model: key.model.trim(),
      ...values,
    });
  return {
    prices,
    subscriptions: answer.subscriptions,
    revision: answer.revision,
  };
}

/** The table without one row. */
export function withoutPrice(answer: PricesAnswer, key: PriceKey): PricesInput {
  return {
    prices: answer.items.filter((price) => !sameKey(price, key)).map(inputOf),
    subscriptions: answer.subscriptions,
    revision: answer.revision,
  };
}

/** The table with `tool` paid by subscription, or not. */
export function withSubscription(
  answer: PricesAnswer,
  tool: AgentTool,
  on: boolean,
): PricesInput {
  const rest = answer.subscriptions.filter((item) => item !== tool);
  return {
    prices: answer.items.map(inputOf),
    subscriptions: on ? [...rest, tool] : rest,
    revision: answer.revision,
  };
}

/** A coding tool's own prices, its patterns among them. */
export function toolPrices(
  prices: readonly ModelPrice[],
  tool: AgentTool,
): ModelPrice[] {
  return prices.filter(
    (price) => price.tool === tool && price.modelService === null,
  );
}

/** The largest amount a price may have, as the server accepts it. */
export const MAX_AMOUNT = 1_000_000;

/** A typed amount: null when it is empty, not a number, below 0 or above `MAX_AMOUNT`. */
export function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) && number >= 0 && number <= MAX_AMOUNT
    ? number
    : null;
}

/** Why a typed amount cannot be saved: `required` when empty, `invalid` when it is no amount; null when it can. */
export function amountProblem(value: string): 'required' | 'invalid' | null {
  if (!value.trim()) return 'required';
  return parseAmount(value) === null ? 'invalid' : null;
}

/** A read-only amount, rounded for display; never use it to initialize editable values. */
export function amountText(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : String(Number(value.toFixed(6)));
}

/** An amount per million tokens with its currency (`$3`, `¥0.5`); the code when the locale has no symbol for it. */
export function priceText(
  value: number,
  currency: string,
  locale: string,
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 6,
    }).format(value);
  } catch {
    return `${amountText(value)} ${currency}`;
  }
}

/** The currencies offered for a price, the one it has first when it is another. */
export const CURRENCIES: readonly string[] = [
  DEFAULT_CURRENCY,
  'CNY',
  'EUR',
  'GBP',
  'JPY',
  'KRW',
  'HKD',
  'SGD',
];

export function currencyOptions(current: string): string[] {
  const code = current.toUpperCase();
  return CURRENCIES.includes(code) ? [...CURRENCIES] : [code, ...CURRENCIES];
}

/** Whether a model of `kind` is priced by its output and cache too, or only by its input (embedding, reranking). */
export const pricedByOutput = (kind: PricedModelKind): boolean =>
  kind === 'chat';

/** The values the price dialog starts from: the saved ones, or empty for a first price (whose cache the dialog prices as its input until changed). */
export function draftOf(price: ModelPrice | null): {
  readonly inputPerM: string;
  readonly outputPerM: string;
  readonly cacheReadPerM: string;
  readonly cacheWritePerM: string;
  readonly currency: string;
  readonly note: string;
} {
  return {
    inputPerM: price ? String(price.inputPerM) : '',
    outputPerM: price ? String(price.outputPerM) : '',
    cacheReadPerM: price ? String(price.cacheReadPerM) : '',
    cacheWritePerM: price ? String(price.cacheWritePerM) : '',
    currency: price?.currency ?? DEFAULT_CURRENCY,
    note: price?.note ?? '',
  };
}

/** One model service and its models to price, the services' enabled ones first, as the server lists them. */
export interface PricedService {
  readonly name: string;
  readonly title: string | null;
  readonly status: OnlinePricedModel['serviceStatus'];
  readonly models: readonly OnlinePricedModel[];
}

export function pricedServices(
  online: readonly OnlinePricedModel[],
): PricedService[] {
  const services = new Map<string, PricedService>();
  for (const item of online) {
    const service = services.get(item.modelService);
    services.set(item.modelService, {
      name: item.modelService,
      title: item.serviceTitle,
      status: item.serviceStatus,
      models: [...(service?.models ?? []), item],
    });
  }
  return [...services.values()];
}
