import {
  type ConversationListQuery,
  type ConversationPage,
  type ConversationSummary,
} from '../../shared/conversations.js';
import { agentsQueryClient } from '../query.js';
import { coalescedInvalidation } from './coalesced-invalidation.js';
import { chatKeys } from './keys.js';

/** What a realtime announcement changes in the cached chat queries, whether or not a chat is showing. */
export class ChatQueries {
  private invalidations?: ReturnType<typeof coalescedInvalidation>;
  invalidateQuery(key: readonly unknown[], exact = false): void {
    (this.invalidations ??= coalescedInvalidation(agentsQueryClient())).add(
      key,
      exact,
    );
  }
  invalidateLists(): void {
    for (const query of agentsQueryClient()
      .getQueryCache()
      .findAll({ queryKey: chatKeys.lists })) {
      if (
        (query.queryKey[3] as ConversationListQuery | undefined)?.archived !==
        true
      )
        this.invalidateQuery(query.queryKey, true);
    }
  }
  observeReceipt(id: string, seenSeq: number): void {
    const update = (item: ConversationSummary): ConversationSummary => {
      if (item.id !== id || (item.seenSeq ?? -1) >= seenSeq) return item;
      return {
        ...item,
        seenSeq,
        read: seenSeq >= (item.lastSeq ?? 0) || item.read,
        needsYou:
          item.needsYou &&
          item.needsYou.reason !== 'confirm' &&
          item.needsYou.seq <= seenSeq
            ? null
            : item.needsYou,
      };
    };
    agentsQueryClient().setQueriesData<
      { pages: ConversationPage[] } | ConversationSummary[]
    >({ queryKey: chatKeys.lists }, (old) =>
      !old
        ? old
        : Array.isArray(old)
          ? old.map(update)
          : {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.map(update),
              })),
            },
    );
  }
  stop(): void {
    this.invalidations?.stop();
    this.invalidations = undefined;
  }
}
