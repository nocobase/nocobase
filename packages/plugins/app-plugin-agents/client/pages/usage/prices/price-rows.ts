/**
 * What the Prices tab lists, without React: the model services' rows, the connected coding tools and how many entries
 * have no price (the tab's badge), plus the tools runtimes report as installed.
 */
import { useQuery } from '@tanstack/react-query';

import type { ModelCatalog } from '../../../../shared/models.js';
import { ONLINE_TOOL, type PricesAnswer } from '../../../../shared/reports.js';
import { agentsKeys } from '../../../api/keys.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import {
  AGENT_TOOLS,
  onlineKey,
  onlinePairs,
  type AgentTool,
  type PriceKey,
} from './model.js';
import {
  EMPTY_DRAFT,
  blank,
  draftAmounts,
  toolModelPriced,
} from './price-draft.js';

export interface OnlineRow {
  readonly key: PriceKey;
  readonly serviceTitle: string;
}

/** Each enabled service's models, then the models priced at a service that no longer offers them. */
export function onlineRows(
  services: ModelCatalog['services'],
  prices: PricesAnswer,
): OnlineRow[] {
  const rows: OnlineRow[] = onlinePairs(services).flatMap(
    ({ service, models }) =>
      models.map((model) => ({
        key: onlineKey(service.name, model),
        serviceTitle: service.title,
      })),
  );
  const listed = new Set(
    rows.map((row) => `${row.key.modelService}/${row.key.model}`),
  );
  for (const price of prices.items)
    if (
      price.tool === ONLINE_TOOL &&
      price.modelService &&
      !listed.has(`${price.modelService}/${price.model}`)
    )
      rows.push({
        key: onlineKey(price.modelService, price.model),
        serviceTitle:
          services.find((service) => service.name === price.modelService)
            ?.title ?? price.modelService,
      });
  return rows;
}

/** The coding tools connected to a runtime, that runs reported, that are paid by subscription or that have prices. */
export function connectedTools(
  prices: PricesAnswer,
  installed: readonly string[],
): AgentTool[] {
  return AGENT_TOOLS.filter(
    (tool) =>
      installed.includes(tool) ||
      prices.seen.some((item) => item.tool === tool) ||
      prices.subscriptions.includes(tool) ||
      prices.items.some((item) => item.tool === tool),
  );
}

/** How many entries of the tab have no price: model service models, and coding tools by tokens with an unpriced model. */
export function unpricedCount(
  prices: PricesAnswer,
  services: ModelCatalog['services'],
  installed: readonly string[],
): number {
  const models = onlineRows(services, prices).filter((row) =>
    blank(draftAmounts(EMPTY_DRAFT, prices, row.key)),
  ).length;
  const tools = connectedTools(prices, installed).filter(
    (tool) =>
      !prices.subscriptions.includes(tool) &&
      prices.seen.some(
        (item) =>
          item.tool === tool &&
          !toolModelPriced(EMPTY_DRAFT, prices, tool, item.model),
      ),
  ).length;
  return models + tools;
}

/** The tools runtimes report as installed; nothing for who may not read runtimes. */
export function useInstalledTools(): readonly string[] {
  const api = useAgentsApi();
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
    retry: false,
  });
  return [
    ...new Set(
      (runners.data ?? []).flatMap((runner) => runner.installedTools ?? []),
    ),
  ];
}
