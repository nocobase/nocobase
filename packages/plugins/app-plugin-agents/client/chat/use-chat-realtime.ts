import {
  CONVERSATIONS_TOPIC,
  type ConversationChanged,
  type ConversationDetail,
} from '../../shared/conversations.js';
import { RUNNERS_TOPIC } from '../../shared/realtime.js';
import { useRealtimeTopic } from '../hooks/use-realtime-topic.js';
import { agentsQueryClient } from '../query.js';
import { useChatControllerHost } from './controller-host.js';
import { chatKeys } from './keys.js';

export function isChatPayload(
  payload: unknown,
): payload is ConversationChanged {
  if (!payload || typeof payload !== 'object') return false;
  const kind = (payload as { kind?: unknown }).kind;
  return (
    kind === 'conversation.messages' ||
    kind === 'conversation.historyReplaced' ||
    kind === 'conversation.changed' ||
    kind === 'conversation.messageUpdated'
  );
}

/**
 * Keeps the conversation details and lists current from the per-user topic. Mounted once, by `ChatProvider` while the
 * chat is available; after a reconnect everything is refetched, since announcements were missed meanwhile.
 */
export function useChatRealtime(enabled: boolean): void {
  const queryClient = agentsQueryClient();
  const host = useChatControllerHost();
  const { queries } = host;
  useRealtimeTopic(
    enabled ? RUNNERS_TOPIC : null,
    () => {
      queries.invalidateQuery(chatKeys.agents);
      // A runtime coming online or going away changes the runtimes an open conversation may switch to.
      queries.invalidateQuery(['agents', 'chat', 'runners']);
    },
    true,
  );
  useRealtimeTopic(
    enabled ? CONVERSATIONS_TOPIC : null,
    (payload) => {
      if (payload === undefined) {
        for (const query of queryClient
          .getQueryCache()
          .findAll({ queryKey: chatKeys.all })) {
          const key = query.queryKey;
          if (
            key[2] === 'conversation' &&
            key.length === 4 &&
            host.controller?.isWatching(String(key[3]))
          )
            continue;
          queries.invalidateQuery(key, true);
        }
        if (host.controller) host.controller.reconnect();
        else queries.invalidateLists();
        return;
      }
      if (!isChatPayload(payload)) return;
      // Only a chat that was opened watches a conversation; without one, the cached queries are all there is to refresh.
      const { controller } = host;
      const receipt =
        payload.kind === 'conversation.changed' &&
        typeof payload.seenSeq === 'number' &&
        Number.isSafeInteger(payload.seenSeq) &&
        payload.seenSeq >= 0;
      if (receipt)
        queries.observeReceipt(payload.conversationId, payload.seenSeq);
      const watched = controller?.isWatching(payload.conversationId) ?? false;
      const ownsSnapshot =
        watched &&
        queryClient
          .getQueryCache()
          .find({
            queryKey: chatKeys.conversation(payload.conversationId),
            exact: true,
          })
          ?.isActive();
      if (
        !receipt &&
        !(watched && payload.kind === 'conversation.messageUpdated') &&
        !(ownsSnapshot && payload.kind === 'conversation.changed')
      )
        queries.invalidateLists();
      if (controller && watched) {
        if (payload.kind === 'conversation.messages')
          void controller
            .messagesChanged(payload.conversationId, payload.lastSeq)
            .catch(() => {});
        else if (payload.kind === 'conversation.messageUpdated')
          controller.messageUpdated(
            payload.conversationId,
            payload.messageId,
            payload.revision,
          );
        else if (payload.kind === 'conversation.historyReplaced')
          controller.historyReplaced(payload);
      }
      if (payload.kind === 'conversation.changed') {
        const key = chatKeys.conversation(payload.conversationId);
        const seenSeq = payload.seenSeq;
        if (
          typeof seenSeq === 'number' &&
          Number.isSafeInteger(seenSeq) &&
          seenSeq >= 0
        ) {
          const current = queryClient.getQueryData<ConversationDetail>(key);
          if ((current?.seenSeq ?? -1) >= seenSeq) return;
          const refresh = () => queries.invalidateQuery(key, true);
          if (
            !controller?.deferReadReceipt(
              payload.conversationId,
              seenSeq,
              refresh,
            )
          )
            refresh();
        } else {
          queries.invalidateQuery(key);
        }
      }
    },
    true,
  );
}
