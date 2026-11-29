import { useTranslation } from '@nocobase/i18n/client';

import type { AgentView } from '../../../shared/agents.js';
import type { OnlineAgentFields } from '../../../shared/online-agents.js';

export type ApiAgent = AgentView & OnlineAgentFields;

/** Apart from the runner agents' list, so refreshing one does not read the other. */
export const apiAgentsKey: readonly string[] = ['agents', 'onlineAgents'];

/** The built-in agent's name, in the viewer's language while it keeps its default. */
export function useApiAgentName(): (
  agent: Pick<ApiAgent, 'name' | 'builtIn'>,
) => string {
  const { t } = useTranslation();
  return (agent) =>
    agent.builtIn && agent.name === 'Assistant'
      ? t('agents.api.builtInName')
      : agent.name;
}
