import { useContext } from 'react';
import { useParams } from 'react-router';
import { useChatPages } from '../../chat/chat-pages.js';
import { chatLinkSearch } from '../../chat/panel-state.js';
import { AgentsOptionsContext } from '../../shell/options.js';

/**
 * Resolve the conversation id for a route at the configured chat path: where a new conversation starts, and the
 * conversation's place in the conversations workspace (`workspacePath`), where `/chat/:conversationId` opens it. Both
 * follow the application's pages: without the conversation list at the chat path (its route excluded or replaced by
 * none), `workspacePath` is null and a new conversation starts in the side panel on the home page.
 */
export function useConversationRoute(): {
  readonly conversationId: string;
  readonly newConversationPath: string;
  readonly workspacePath: string | null;
} {
  const { conversationId = '' } = useParams();
  const { chatPath } = useContext(AgentsOptionsContext);
  const { list } = useChatPages(chatPath);
  return {
    conversationId,
    newConversationPath: list
      ? `${chatPath}?draft=1`
      : `/${chatLinkSearch('new')}`,
    workspacePath: list
      ? `${chatPath}?${new URLSearchParams({ conversation: conversationId }).toString()}`
      : null,
  };
}
