/** The team default Agent as the Agent page reads it (`team-default.tsx`). */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import type { AgentView } from '../../../shared/agents.js';
import type { ChatSettings } from '../../../shared/conversations.js';
import { chatKeys } from '../../chat/keys.js';
import { useChatApi } from '../../chat/use-chat-api.js';

/** The team's chat settings; only agents readers see the configured default. */
export function useTeamSettings(): UseQueryResult<ChatSettings> {
  const api = useChatApi();
  return useQuery({
    queryKey: chatKeys.settings,
    queryFn: () => api.settings(),
    retry: false,
  });
}

/** The team default Agent's id: null when none is set, undefined while it is not known (loading or unreadable). */
export function useTeamDefaultAgentId(): string | null | undefined {
  return useTeamSettings().data?.defaultAgentId;
}

/** Whether `agent` can be the team default: enabled and open to every member. */
export function eligibleTeamDefault(agent: AgentView): boolean {
  return agent.status === 'enabled' && !agent.chatRoles?.length;
}
