import {
  ChatConversationPage,
  useConversationRoute,
} from '@nocobase/app-plugin-agents/client/page-kit/agentChat';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the agentChat route. */
export function AgentChatPage(): ReactElement {
  const conversation = useConversationRoute();
  return <ChatConversationPage {...conversation} />;
}

const Page: ComponentType = withAgents(AgentChatPage);
export default Page;
