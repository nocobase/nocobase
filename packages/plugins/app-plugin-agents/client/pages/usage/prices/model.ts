/**
 * Agent management › Usage › Prices without React: what is priced and how a price is keyed. A
 * price belongs to a source and a model (`@nocobase/app-plugin-agents/shared/reports`): an online model's to its model
 * service, so (service, model); a coding tool's to the tool, so (tool, model).
 */
import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';
import { ONLINE_TOOL, type ModelPrice } from '../../../../shared/reports.js';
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
