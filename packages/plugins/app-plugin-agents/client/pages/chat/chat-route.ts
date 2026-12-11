import { useContext } from 'react';
import { useParams } from 'react-router';
import { AgentsOptionsContext } from '../../shell/options.js';

/**
 * Resolve the conversation id for a route at the configured chat path: the draft link, and the conversation's place in
 * the conversations workspace (`workspacePath`), where `/chat/:conversationId` opens it.
 */
export function useConversationRoute(): {
  readonly conversationId: string;
  readonly newConversationPath: string;
  readonly workspacePath: string;
} {
  const { conversationId = '' } = useParams();
  const { chatPath } = useContext(AgentsOptionsContext);
  return {
    conversationId,
    newConversationPath: chatPath + '?draft=1',
    workspacePath: `${chatPath}?${new URLSearchParams({ conversation: conversationId }).toString()}`,
  };
}
