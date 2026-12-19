import type { ChatAgent } from '../../shared/conversations.js';
import { ONLINE_AGENT_ID } from './agent-mode.js';
import { newConversationAgent } from './message-model.js';
import { useChatPanel } from './provider.js';
import { useChatAgents, useChatAgentsAvailable } from './use-chat.js';

export interface DefaultChatAgent {
  readonly agent: ChatAgent | null;
  readonly agents: readonly ChatAgent[];
  readonly loading: boolean;
  readonly ready: boolean;
  readonly chatAgentsAvailable: boolean | undefined;
  readonly remember: (agentId: string) => void;
}

const empty: readonly ChatAgent[] = [];

/** Share the panel's choice and per-person memory, including while the panel is closed. */
export function useDefaultChatAgent(
  picked: string | null = null,
  enabled: boolean = true,
): DefaultChatAgent {
  const panel = useChatPanel();
  const query = useChatAgents(enabled);
  const chatAgentsAvailable = useChatAgentsAvailable(enabled);
  const agents = query.data ?? empty;
  const first =
    chatAgentsAvailable === false
      ? null
      : (agents.find((agent) => agent.mode === 'online') ?? null);
  return {
    agent:
      picked === ONLINE_AGENT_ID
        ? first
        : (newConversationAgent(agents, picked, panel.lastAgentId) ?? first),
    agents,
    loading: query.isLoading,
    ready: query.isSuccess,
    chatAgentsAvailable,
    remember: (id) => panel.rememberAgent?.(id),
  };
}
