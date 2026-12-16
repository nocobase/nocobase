/** The kind of an agent the Agent page shows, and what its rows and settings say of it. */
import { useTranslation } from '@nocobase/i18n/client';

import type { AgentView } from '../../../shared/agents.js';
import { agentModelOf, TOOL_LABELS } from '../../../shared/model-catalog.js';

export type AgentKindName = 'chat' | 'coding';

export function kindOf(agent: Pick<AgentView, 'source'>): AgentKindName {
  return agent.source === 'service' ? 'chat' : 'coding';
}

/** A Chat Agent's service title, or a Coding Agent's tool label. */
export function sourceTitle(agent: AgentView): string {
  if (agent.chat) return agent.serviceTitle ?? agent.chat.modelService;
  return agent.tool ? (TOOL_LABELS[agent.tool] ?? agent.tool) : '';
}

/** The model id the agent answers with. */
export function modelIdOf(agent: AgentView): string | null {
  return agent.chat?.model ?? agentModelOf(agent).model ?? null;
}

/** Where a Coding Agent can run now, in a few words. */
export function useWhere(): (agent: AgentView) => string {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return ({ runners }) =>
    runners.team + runners.personal === 0
      ? t('agents.where.noneOnline')
      : runners.team > 0 && runners.personal > 0
        ? t('agents.where.both', {
            team: runners.team,
            personal: runners.personal,
          })
        : runners.team > 0
          ? t('agents.where.team', { count: runners.team })
          : t('agents.where.personal', { count: runners.personal });
}
