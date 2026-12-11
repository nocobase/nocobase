/** The team default Agent as the Agent page reads it (`team-default.tsx`). */
import { useQuery } from '@tanstack/react-query';

import type { AgentView } from '../../../shared/agents.js';
import { chatKeys } from '../../chat/keys.js';
import { useChatApi } from '../../chat/use-chat.js';

/** The team's chat settings; every signed-in person reads them. */
export function useTeamDefaultAgentId(): string | null | undefined {
  const api = useChatApi();
  const settings = useQuery({
    queryKey: chatKeys.settings,
    queryFn: () => api.settings(),
    retry: false,
  });
  // Unreadable settings read as none set, so the bar still shows what can be chosen.
  return settings.data
    ? settings.data.defaultAgentId
    : settings.isError
      ? null
      : undefined;
}

/** Whether `agent` can be the team default: enabled and open to every member. */
export function eligibleTeamDefault(agent: AgentView): boolean {
  return agent.status === 'enabled' && !agent.chatRoles?.length;
}
