/**
 * Who uses each model service, and what it cost over the last 30 days, for the Models page.
 *
 * An online agent uses its own model's service, or the default chat model's when it follows the default; without the
 * agents grant, only the built-in assistant is known, on the default chat model's service. The cost adds up the
 * usage report by model for the models only this service offers; a model id two services share cannot be told apart in
 * the report, so a service offering one shows no cost. Without the usage grant, no cost is read.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';

import type { ModelServiceView } from '../../shared/models.js';
import type { Costs } from '../../shared/reports.js';
import { agentsKeys } from '../api/keys.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useText } from '../hooks/use-vocabulary.js';

export interface ServiceUser {
  readonly id: string;
  readonly name: string;
}

export interface ServiceUsage {
  /** The agents that answer with a model of the service. */
  readonly agentsOf: (service: string) => readonly ServiceUser[];
  /** The last 30 days' cost; undefined while unknown or not readable, null when nothing was priced. */
  readonly costOf: (service: ModelServiceView) => Costs | null | undefined;
}

const DAY_MS = 24 * 3600 * 1000;

/** The last 30 days, today included, as the usage report takes them. */
function lastThirtyDays(): { readonly from: string; readonly to: string } {
  const now = Date.now();
  return {
    from: new Date(now - 29 * DAY_MS).toISOString().slice(0, 10),
    to: new Date(now).toISOString().slice(0, 10),
  };
}

export function useServiceUsage(
  services: readonly ModelServiceView[] | undefined,
): ServiceUsage {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canReadUsage = useCan({
    resource: { type: 'settings', id: 'agents.prices' },
    action: 'read',
  }).can;
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
  });
  // The day changes the query key at most once a day.
  const { from, to } = lastThirtyDays();
  const usage = useQuery({
    queryKey: agentsKeys.usage({ from, to, groupBy: 'model' }),
    queryFn: () => api.usage({ from, to, groupBy: 'model' }),
    enabled: canReadUsage,
  });
  const canReadAgents = useCan({
    resource: { type: 'settings', id: 'agents.agents' },
    action: 'read',
  }).can;
  const agents = useQuery({
    queryKey: agentsKeys.allAgents,
    queryFn: () => api.agents({ include: 'online' }),
    enabled: canReadAgents,
  });
  const text = useText();
  const fallback = defaults.data?.effectiveChat?.modelService ?? null;
  const online = (agents.data ?? []).filter((agent) => agent.online);
  return {
    agentsOf: (service) =>
      agents.data
        ? online
            .filter(
              (agent) => (agent.online?.modelService ?? fallback) === service,
            )
            .map((agent) => ({
              id: agent.id,
              name: text(agent.nameText, agent.name),
            }))
        : fallback === service
          ? [{ id: 'online', name: t('services.usage.builtinAgent') }]
          : [],
    costOf: (service) => {
      if (!usage.data || !services) return undefined;
      const own = new Set(service.models.map((model) => model.value));
      const shared = services.some(
        (other) =>
          other.name !== service.name &&
          other.models.some((model) => own.has(model.value)),
      );
      if (shared) return undefined;
      const total: Record<string, number> = {};
      let priced = false;
      for (const row of usage.data.rows) {
        if (!own.has(row.key) || !row.cost) continue;
        priced = true;
        for (const [currency, amount] of Object.entries(row.cost))
          total[currency] = (total[currency] ?? 0) + amount;
      }
      return priced ? total : null;
    },
  };
}
