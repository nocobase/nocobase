/** The queries and paths the Agent pages share. */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useResolvedPath } from 'react-router';

import type { AgentChange } from '../../../shared/agents.js';
import type { ChatSettings } from '../../../shared/conversations.js';
import { agentsKeys } from '../../api/keys.js';
import { chatKeys } from '../../chat/keys.js';
import { useChatApi } from '../../chat/use-chat.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';

/** The Agent list's path wherever the application mounts it. */
export function useAgentsListPath(): string {
  return useResolvedPath('..', { relative: 'path' }).pathname;
}

/** The team's chat settings, its default agent among them. */
export function useChatSettings(): UseQueryResult<ChatSettings> {
  const api = useChatApi();
  return useQuery({
    queryKey: chatKeys.settings,
    queryFn: () => api.settings(),
  });
}

/** What changed in an agent's settings, newest first. */
export function useAgentHistory(
  agentId: string,
): UseQueryResult<AgentChange[]> {
  const api = useAgentsApi();
  return useQuery({
    queryKey: agentsKeys.agentHistory(agentId),
    queryFn: () => api.agentHistory(agentId),
  });
}
