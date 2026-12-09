import { useContext } from 'react';
import { useParams } from 'react-router';
import { AgentsOptionsContext } from '../../shell/options.js';

/** Resolve the conversation id and draft link for a route at the configured chat path. */
export function useConversationRoute(): {
  readonly conversationId: string;
  readonly newConversationPath: string;
} {
  const { conversationId = '' } = useParams();
  const { chatPath } = useContext(AgentsOptionsContext);
  return { conversationId, newConversationPath: chatPath + '?draft=1' };
}
