import {
  ChatConversationPage,
  useConversationRoute,
} from '@nocobase/app-plugin-agents/client/page-kit/agentChat';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/**
 * Compose the agentChat route: the conversation opens in the conversations workspace, keeping a draft handed over
 * with the navigation. An application that leaves out the conversation list (excluding `agentConversations`) keeps
 * this route as the conversation's own page, `ChatConversationPage`.
 */
export function AgentChatPage(): ReactElement {
  const { conversationId, newConversationPath, workspacePath } =
    useConversationRoute();
  const location = useLocation();
  const state: unknown = location.state;
  if (workspacePath === null)
    return (
      <ChatConversationPage
        conversationId={conversationId}
        newConversationPath={newConversationPath}
      />
    );
  return <Navigate replace to={workspacePath + location.hash} state={state} />;
}

const Page: ComponentType = withAgents(AgentChatPage);
export default Page;
