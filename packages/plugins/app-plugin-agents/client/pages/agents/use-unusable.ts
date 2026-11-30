/** Why a model API agent cannot answer now, read from the model services and the default chat model. */
import { useQuery } from '@tanstack/react-query';

import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import type { ApiAgent } from './api-agent-name.js';
import { apiWhy, type UnusableWhy } from './unusable.js';

/** What each model API agent's reason needs: the services and whether a default chat model is set. */
export function useServiceFacts(): {
  readonly why: (agent: ApiAgent) => UnusableWhy | null;
} {
  const api = useAgentsApi();
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const defaults = useQuery({
    queryKey: ['agents', 'modelDefaults'],
    queryFn: () => api.modelDefaults(),
  });
  const hasDefault = defaults.data
    ? Boolean(defaults.data.effectiveChat ?? defaults.data.chat)
    : undefined;
  return { why: (agent) => apiWhy(agent, services.data, hasDefault) };
}

/** Why a model API agent cannot answer now, from its service and the default chat model. */
export function useApiAgentWhy(agent: ApiAgent | null): UnusableWhy | null {
  const facts = useServiceFacts();
  return agent ? facts.why(agent) : null;
}
