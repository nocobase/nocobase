import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  agentsQueryClient,
  useChatApi,
  useConversationList,
} from '../../chat.js';
import { ATTENTION_KEY } from '../../shell/attention.js';

/** What to open: a conversation, or a new one when there is none (`id: null`). */
export interface DefaultConversation {
  readonly id: string | null;
}

/**
 * The conversation to open when the address names none: the latest that needs the viewer, else the latest. Undefined
 * while that is being decided; null when the conversations cannot be read, so there is nothing to choose from.
 */
export function useDefaultConversation(
  enabled: boolean,
): DefaultConversation | null | undefined {
  // The query the list beside it shows, so both read it once.
  const list = useConversationList({ archived: false }, enabled);
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  // A list being read again may still hold a conversation that was just deleted.
  const read = enabled && list.data !== undefined && !list.isFetching;
  const waiting = items.find((item) => item.needsYou);
  const more =
    read && !waiting && list.hasNextPage && !list.isFetchNextPageError;
  // Older pages are read only when the server says that a conversation in them needs the viewer.
  const api = useChatApi();
  const attention = useQuery(
    {
      queryKey: ATTENTION_KEY,
      queryFn: () => api.attention(),
      enabled: more,
    },
    agentsQueryClient(),
  );
  const older =
    more && !attention.isFetching && Boolean(attention.data?.needsYou);
  const { fetchNextPage } = list;
  useEffect(() => {
    if (older) void fetchNextPage();
  }, [older, fetchNextPage]);

  if (enabled && list.isError && !list.data) return null;
  if (!read || older || (more && attention.isFetching)) return undefined;
  return { id: (waiting ?? items[0])?.id ?? null };
}
