import { useConversationRoute } from '@nocobase/app-plugin-agents/client/page-kit/agentChat';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/**
 * Compose the agentChat route: the conversation opens in the conversations workspace, keeping a draft handed over
 * with the navigation. An application that wants the single-conversation page renders `ChatConversationPage` (also
 * exported from the page kit) with `useConversationRoute()` here instead.
 */
export function AgentChatPage(): ReactElement {
  const { workspacePath } = useConversationRoute();
  const location = useLocation();
  const state: unknown = location.state;
  return <Navigate replace to={workspacePath + location.hash} state={state} />;
}

const Page: ComponentType = withAgents(AgentChatPage);
export default Page;
