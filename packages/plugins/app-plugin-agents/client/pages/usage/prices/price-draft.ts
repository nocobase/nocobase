/**
 * The prices tab's edits before they are saved, without React: amounts typed per source and model, rows removed, the
 * coding tools paid by subscription and the currency of the model services' prices. Saving sends the whole table
 * (`PUT /prices`) with the edits applied. An empty cache read price means the input price.
 */
import {
  ONLINE_TOOL,
  priceFor,
  type ModelPrice,
  type ModelPriceInput,
  type PricesAnswer,
  type PricesInput,
} from '../../../../shared/reports.js';
import {
  exactPrice,
  parseAmount,
  toolKey,
  type AgentTool,
  type PriceKey,
} from './model.js';

/** The three amounts a row edits, as typed. */
export interface Amounts {
  readonly input: string;
  readonly cacheRead: string;
  readonly output: string;
}

export interface PriceDraft {
  readonly rows: Readonly<
    Record<string, { readonly key: PriceKey; readonly amounts: Amounts }>
  >;
  /** Rows taken out of the table, by `keyId`. */
  readonly removed: readonly string[];
  /** The coding tools paid by subscription; null when unchanged. */
  readonly subscriptions: readonly string[] | null;
  /** The currency of the model services' prices; null when unchanged. */
  readonly currency: string | null;
}

export const EMPTY_DRAFT: PriceDraft = {
  rows: {},
  removed: [],
  subscriptions: null,
  currency: null,
};

export const NO_AMOUNTS: Amounts = { input: '', cacheRead: '', output: '' };

export function keyId(key: PriceKey): string {
  return JSON.stringify([
    key.tool,
    key.modelService ?? null,
    key.model.trim().toLowerCase(),
  ]);
}

/** A saved price as the row edits it, exactly (never rounded); the cache read price is left empty when it is the input price. */
export function amountsOf(price: ModelPrice | null): Amounts {
  if (!price) return NO_AMOUNTS;
  return {
    input: String(price.inputPerM),
    output: String(price.outputPerM),
    cacheRead:
      price.cacheReadPerM === price.inputPerM
        ? ''
        : String(price.cacheReadPerM),
  };
}

const sameAmounts = (a: Amounts, b: Amounts): boolean =>
  a.input.trim() === b.input.trim() &&
  a.cacheRead.trim() === b.cacheRead.trim() &&
  a.output.trim() === b.output.trim();

/** Whether a row holds no price. */
export const blank = (amounts: Amounts): boolean =>
  !amounts.input.trim() && !amounts.cacheRead.trim() && !amounts.output.trim();

/** Whether an amount is not a number of 0 or more. */
export const invalidAmount = (value: string): boolean =>
  parseAmount(value) === null;

/** The saved price of `key` unless the draft removed it. */
function basePrice(
  draft: PriceDraft,
  answer: PricesAnswer,
  key: PriceKey,
): ModelPrice | null {
  return draft.removed.includes(keyId(key))
    ? null
    : exactPrice(answer.items, key);
}

/** What the row of `key` shows now. */
export function draftAmounts(
  draft: PriceDraft,
  answer: PricesAnswer,
  key: PriceKey,
): Amounts {
  return (
    draft.rows[keyId(key)]?.amounts ?? amountsOf(basePrice(draft, answer, key))
  );
}

export function setAmounts(
  draft: PriceDraft,
  answer: PricesAnswer,
  key: PriceKey,
  amounts: Amounts,
): PriceDraft {
  const id = keyId(key);
  const rows = { ...draft.rows };
  const saved = exactPrice(answer.items, key);
  const removed = draft.removed.filter((item) => item !== id);
  if (sameAmounts(amounts, amountsOf(saved))) delete rows[id];
  else rows[id] = { key, amounts };
  return { ...draft, rows, removed };
}

/** Takes a row out of the table. */
export function removeRow(draft: PriceDraft, key: PriceKey): PriceDraft {
  const id = keyId(key);
  const rows = { ...draft.rows };
  delete rows[id];
  return {
    ...draft,
    rows,
    removed: draft.removed.includes(id)
      ? draft.removed
      : [...draft.removed, id],
  };
}

export function draftSubscriptions(
  draft: PriceDraft,
  answer: PricesAnswer,
): readonly string[] {
  return draft.subscriptions ?? answer.subscriptions;
}

export function setSubscription(
  draft: PriceDraft,
  answer: PricesAnswer,
  tool: AgentTool,
  on: boolean,
): PriceDraft {
  const rest = draftSubscriptions(draft, answer).filter(
    (item) => item !== tool,
  );
  const next = on ? [...rest, tool] : rest;
  const same =
    next.length === answer.subscriptions.length &&
    next.every((item) => answer.subscriptions.includes(item));
  return { ...draft, subscriptions: same ? null : next };
}

/** The currency most model service prices are in; else most prices; else US dollars. */
export function savedCurrency(answer: PricesAnswer): string {
  const count = (items: readonly ModelPrice[]) => {
    const counts = new Map<string, number>();
    for (const item of items)
      counts.set(item.currency, (counts.get(item.currency) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };
  return (
    count(answer.items.filter((item) => item.tool === ONLINE_TOOL)) ??
    count(answer.items) ??
    'USD'
  );
}

export function setCurrency(
  draft: PriceDraft,
  answer: PricesAnswer,
  currency: string,
): PriceDraft {
  return {
    ...draft,
    currency: currency === savedCurrency(answer) ? null : currency,
  };
}

/** How many prices the draft changes: rows typed or removed, tools switched, and the currency. */
export function changeCount(draft: PriceDraft, answer: PricesAnswer): number {
  const subscriptions = draft.subscriptions
    ? [
        ...draft.subscriptions.filter(
          (tool) => !answer.subscriptions.includes(tool),
        ),
        ...answer.subscriptions.filter(
          (tool) => !draft.subscriptions!.includes(tool),
        ),
      ].length
    : 0;
  return (
    Object.keys(draft.rows).length +
    draft.removed.filter((id) => !(id in draft.rows)).length +
    subscriptions +
    (draft.currency ? 1 : 0)
  );
}

/** Whether every typed amount is a number of 0 or more. */
export function draftValid(draft: PriceDraft): boolean {
  return Object.values(draft.rows).every(
    ({ amounts }) =>
      !invalidAmount(amounts.input) &&
      !invalidAmount(amounts.cacheRead) &&
      !invalidAmount(amounts.output),
  );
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

/** The whole table with the draft applied; null while an amount is not a number. */
export function draftInput(
  draft: PriceDraft,
  answer: PricesAnswer,
): PricesInput | null {
  if (!draftValid(draft)) return null;
  const currency = draft.currency ?? savedCurrency(answer);
  const online = (tool: string) => tool === ONLINE_TOOL;
  const prices: ModelPriceInput[] = [];
  const edited = new Set(Object.keys(draft.rows));
  for (const item of answer.items) {
    const id = keyId(item);
    if (draft.removed.includes(id) || edited.has(id)) continue;
    prices.push({
      ...inputOf(item),
      ...(online(item.tool) && draft.currency ? { currency } : {}),
    });
  }
  for (const { key, amounts } of Object.values(draft.rows)) {
    if (blank(amounts)) continue;
    const saved = exactPrice(answer.items, key);
    const inputPerM = parseAmount(amounts.input) ?? 0;
    prices.push({
      tool: key.tool,
      modelService: key.modelService,
      model: saved?.model ?? key.model.trim(),
      inputPerM,
      outputPerM: parseAmount(amounts.output) ?? 0,
      cacheReadPerM: amounts.cacheRead.trim()
        ? (parseAmount(amounts.cacheRead) ?? 0)
        : inputPerM,
      cacheWritePerM: saved?.cacheWritePerM ?? 0,
      currency: online(key.tool) || !saved ? currency : saved.currency,
      note: saved?.note ?? null,
    });
  }
  return { prices, subscriptions: [...draftSubscriptions(draft, answer)] };
}

/** The price that applies to a coding tool's model now: its own row as drafted, else the most specific rule. */
export function toolModelPriced(
  draft: PriceDraft,
  answer: PricesAnswer,
  tool: AgentTool,
  model: string,
): boolean {
  const own = draftAmounts(draft, answer, toolKey(tool, model));
  if (!blank(own)) return true;
  const rules = answer.items.filter(
    (price) =>
      !draft.removed.includes(keyId(price)) &&
      keyId(price) !== keyId(toolKey(tool, model)),
  );
  return (
    priceFor(
      { prices: rules, subscriptions: [] },
      { tool, modelService: null, model },
    ) !== null
  );
}
