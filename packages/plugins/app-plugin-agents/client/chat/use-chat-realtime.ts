import { useEffect, useMemo } from 'react';
import {
  CONVERSATIONS_TOPIC,
  type ConversationChanged,
  type ConversationDetail,
} from '../../shared/conversations.js';
import { RUNNERS_TOPIC } from '../../shared/realtime.js';
import { useRealtimeTopic } from '../hooks/use-realtime-topic.js';
import { agentsQueryClient } from '../query.js';
import { chatKeys } from './keys.js';
import { useChatControllerScope } from './controller-context.js';
import { coalescedInvalidation } from './coalesced-invalidation.js';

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
  const scope = useChatControllerScope();
  const fallback = useMemo(
    () => coalescedInvalidation(queryClient),
    [queryClient],
  );
  useEffect(() => fallback.stop, [fallback]);
  useRealtimeTopic(
    enabled ? RUNNERS_TOPIC : null,
    () => {
      const controller = scope.current();
      if (controller) controller.invalidateQuery(chatKeys.agents);
      else fallback.add(chatKeys.agents);
    },
    true,
  );
  useRealtimeTopic(
    enabled ? CONVERSATIONS_TOPIC : null,
    (payload) => {
      const controller = scope.current();
      const invalidate = (key: readonly unknown[], exact = false) => {
        if (controller) controller.invalidateQuery(key, exact);
        else fallback.add(key, exact);
      };
      if (payload === undefined) {
        for (const query of queryClient
          .getQueryCache()
          .findAll({ queryKey: chatKeys.all })) {
          const key = query.queryKey;
          if (
            key[2] === 'conversation' &&
            key.length === 4 &&
            controller?.isWatching(String(key[3]))
          )
            continue;
          invalidate(key, true);
        }
        controller?.reconnect();
        return;
      }
      if (!isChatPayload(payload)) return;
      const receipt =
        payload.kind === 'conversation.changed' &&
        typeof payload.seenSeq === 'number' &&
        Number.isSafeInteger(payload.seenSeq) &&
        payload.seenSeq >= 0;
      if (receipt)
        controller?.observeReceipt(payload.conversationId, payload.seenSeq);
      const watched = controller?.isWatching(payload.conversationId);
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
      ) {
        if (controller) controller.invalidateLists();
        else invalidate(chatKeys.lists);
      }
      if (controller?.isWatching(payload.conversationId)) {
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
          const refresh = () => invalidate(key, true);
          if (
            !controller?.deferReadReceipt(
              payload.conversationId,
              seenSeq,
              refresh,
            )
          )
            refresh();
        } else {
          invalidate(key);
        }
      }
    },
    true,
  );
}
