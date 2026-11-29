import { useTranslation } from '@nocobase/i18n/client';

import type { AgentView } from '../../../shared/agents.js';
import type { OnlineAgentFields } from '../../../shared/online-agents.js';
import { agentsKeys } from '../../api/keys.js';

export type ApiAgent = AgentView & OnlineAgentFields;

export const apiAgentsKey: readonly string[] = [...agentsKeys.agents, 'online'];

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
