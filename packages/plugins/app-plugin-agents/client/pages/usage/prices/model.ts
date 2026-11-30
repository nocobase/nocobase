/**
 * Agent management › Usage › Prices without React: what is priced, and the price table as it is edited one row at a time. A
 * price belongs to a source and a model (`@nocobase/app-plugin-agents/shared/reports`): an online model's to its model
 * service, so (service, model); a coding tool's to the tool, so (tool, model).
 */
import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';
import {
  DEFAULT_CURRENCY,
  ONLINE_TOOL,
  type ModelPrice,
  type ModelPriceInput,
  type PricesAnswer,
  type PricesInput,
} from '../../../../shared/reports.js';
import type { ModelCatalog } from '../../../../shared/models.js';

export { AGENT_TOOLS, type AgentTool };

/** A price's source and model. */
export interface PriceKey {
  readonly tool: string;
  readonly modelService: string | null;
  readonly model: string;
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

/** A coding tool's own prices, its patterns among them. */
export function toolPrices(
  prices: readonly ModelPrice[],
  tool: AgentTool,
): ModelPrice[] {
  return prices.filter(
    (price) => price.tool === tool && price.modelService === null,
  );
}

/** A typed amount: empty counts as 0; null when it is not a number of 0 or more. */
export function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  const number = Number(trimmed);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/** A read-only amount, rounded for display; never use it to initialize editable values. */
export function amountText(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : String(Number(value.toFixed(6)));
}

/** The (service, model) pairs online agents may use, so the ones priced: each enabled service's models, in order. */
export function onlinePairs(services: ModelCatalog['services']): {
  readonly service: ModelCatalog['services'][number];
  readonly models: string[];
}[] {
  return services
    .filter((service) => service.models.length > 0)
    .map((service) => ({
      service,
      models: service.models.map((model) => model.value),
    }));
}

/** A row's amounts as typed: input, cache read and output per million tokens. */
export interface AmountTexts {
  readonly input: string;
  readonly cacheRead: string;
  readonly output: string;
}

export const BLANK_AMOUNTS: AmountTexts = {
  input: '',
  cacheRead: '',
  output: '',
};

/** One string per source and model, matching models the way prices do (trimmed, any case). */
export function keyId(key: PriceKey): string {
  return [
    key.tool,
    key.modelService ?? '',
    key.model.trim().toLowerCase(),
  ].join('\u0000');
}

/** A saved price's amounts as the fields show them, exactly (`1e-7` stays `1e-7`); blank without a price. */
export function textsOf(price: ModelPrice | null): AmountTexts {
  if (!price) return BLANK_AMOUNTS;
  return {
    input: String(price.inputPerM),
    cacheRead: price.cacheReadPerM ? String(price.cacheReadPerM) : '',
    output: String(price.outputPerM),
  };
}

const sameTexts = (a: AmountTexts, b: AmountTexts): boolean =>
  a.input.trim() === b.input.trim() &&
  a.cacheRead.trim() === b.cacheRead.trim() &&
  a.output.trim() === b.output.trim();

const blankTexts = (texts: AmountTexts): boolean =>
  !texts.input.trim() && !texts.cacheRead.trim() && !texts.output.trim();

/** The typed amounts as numbers, an empty field counting as 0; null when one is not a number of 0 or more. */
export function amountsOf(texts: AmountTexts): {
  readonly inputPerM: number;
  readonly cacheReadPerM: number;
  readonly outputPerM: number;
} | null {
  const inputPerM = parseAmount(texts.input);
  const cacheReadPerM = parseAmount(texts.cacheRead);
  const outputPerM = parseAmount(texts.output);
  return inputPerM === null || cacheReadPerM === null || outputPerM === null
    ? null
    : { inputPerM, cacheReadPerM, outputPerM };
}

/**
 * What the page holds before it is saved: the rows typed into (by `keyId`), the rules removed, the coding tools paid
 * by subscription and the currency of every price.
 */
export interface PricesDraft {
  readonly edits: ReadonlyMap<
    string,
    { readonly key: PriceKey; readonly texts: AmountTexts }
  >;
  readonly removed: ReadonlyMap<string, PriceKey>;
  readonly subscriptions: readonly string[];
  readonly currency: string;
}

/** The currency most prices use, the default one when there are none. */
export function mainCurrency(prices: readonly ModelPrice[]): string {
  const counts = new Map<string, number>();
  for (const price of prices)
    counts.set(price.currency, (counts.get(price.currency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? DEFAULT_CURRENCY;
}

export function emptyDraft(answer: PricesAnswer): PricesDraft {
  return {
    edits: new Map(),
    removed: new Map(),
    subscriptions: answer.subscriptions,
    currency: mainCurrency(answer.items),
  };
}

/** What a row shows: what was typed into it, else its saved price. */
export function shownTexts(
  draft: PricesDraft,
  key: PriceKey,
  saved: ModelPrice | null,
): AmountTexts {
  return draft.edits.get(keyId(key))?.texts ?? textsOf(saved);
}

/** How many things the draft changes: each row typed into, each rule removed, each tool billed otherwise, the currency. */
export function changeCount(answer: PricesAnswer, draft: PricesDraft): number {
  let count = 0;
  for (const { key, texts } of draft.edits.values())
    if (!sameTexts(texts, textsOf(exactPrice(answer.items, key)))) count += 1;
  count += draft.removed.size;
  const before = new Set(answer.subscriptions);
  const after = new Set(draft.subscriptions);
  for (const tool of new Set([...before, ...after]))
    if (before.has(tool) !== after.has(tool)) count += 1;
  if (answer.items.length > 0 && draft.currency !== mainCurrency(answer.items))
    count += 1;
  return count;
}

/** Whether some typed amount is not a number of 0 or more. */
export function draftInvalid(draft: PricesDraft): boolean {
  return [...draft.edits.values()].some(
    ({ texts }) => amountsOf(texts) === null,
  );
}

/**
 * The whole table to save: the saved prices with the typed amounts applied (a row emptied of every amount is removed),
 * the removed rules left out, new rows added, and, when the currency changed, every price in it. What a row had besides
 * its amounts (cache writes, its note) is kept.
 */
export function draftInput(
  answer: PricesAnswer,
  draft: PricesDraft,
): PricesInput {
  const currencyChanged = draft.currency !== mainCurrency(answer.items);
  const seen = new Set<string>();
  const prices: ModelPriceInput[] = [];
  for (const price of answer.items) {
    const id = keyId(price);
    seen.add(id);
    if (draft.removed.has(id)) continue;
    const edit = draft.edits.get(id);
    const currency = currencyChanged ? draft.currency : price.currency;
    if (!edit) {
      prices.push({ ...inputOf(price), currency });
      continue;
    }
    if (blankTexts(edit.texts)) continue;
    const amounts = amountsOf(edit.texts);
    if (!amounts) continue;
    prices.push({ ...inputOf(price), ...amounts, currency });
  }
  for (const [id, { key, texts }] of draft.edits) {
    if (seen.has(id) || blankTexts(texts)) continue;
    const amounts = amountsOf(texts);
    if (!amounts) continue;
    prices.push({
      tool: key.tool,
      modelService: key.modelService,
      model: key.model.trim(),
      ...amounts,
      currency: draft.currency,
    });
  }
  return { prices, subscriptions: [...draft.subscriptions] };
}
