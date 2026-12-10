/**
 * Prefetching the queries the panel first reads into
 * `agentsQueryClient()`. The layout starts it once the page is idle after sign-in, the header button when it is
 * hovered or focused, and the panel itself when it opens (a click, ⌘J / Ctrl+J or a `?chat=` link), so data can arrive while the panel downloads.
 */
import type { ApiClient } from '@nocobase/app-client';
import { withNamespace } from '@nocobase/i18n/client';
import {
  createContext,
  useContext,
  type ComponentType,
  type Context,
} from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import type {
  ConversationListQuery,
  ConversationPage,
} from '../../shared/conversations.js';
import { ChatDataApi } from '../chat/data-api.js';
import { loadChatRuntime } from '../chat/controller-context.js';
import { chatKeys } from '../chat/keys.js';
import { agentsQueryClient } from '../query.js';

/** The panel, in this plugin's namespace. */
export type ChatPanelComponent = ComponentType<{ readonly width?: number }>;

let loaded: ChatPanelComponent | undefined;
let loading: Promise<ChatPanelComponent> | undefined;

/**
 * The panel's code, downloaded once; a failed download is tried again on the next call. It imports `chat-panel`
 * rather than the `client/panel/` entry, which would also bring the conversation page and the workspace.
 */
export function loadChatPanel(): Promise<ChatPanelComponent> {
  loading ??= Promise.all([
    import('../panel/chat-panel.js'),
    loadChatRuntime(),
  ]).then(
    ([module]) => {
      loaded = withNamespace(
        ACCESS_NAMESPACE,
        module.ChatPanel as ComponentType<object>,
      ) as ChatPanelComponent;
      return loaded;
    },
    (error: unknown) => {
      loading = undefined;
      throw error;
    },
  );
  return loading;
}

/** The panel's code when it has already arrived, so it renders without waiting a turn. */
export function loadedChatPanel(): ChatPanelComponent | undefined {
  return loaded;
}

/** The list the panel's history shows first: the viewer's conversations that are not archived. */
const FIRST_LIST: ConversationListQuery = { archived: false };

/**
 * Fetches what the panel's first screen reads, with the same keys and stale times as the hooks that read it, so a
 * fresh entry is not fetched again. The conversation list waits for `conversations` (the realtime topic is
 * subscribed), as `useConversationList` does, so no change made before the subscription is missed.
 */
export function prefetchChatPanelData(
  api: ApiClient,
  { conversations }: { readonly conversations: boolean },
): void {
  const client = agentsQueryClient();
  const chat = new ChatDataApi(api);
  // A prefetch never throws: a failure is left for the panel's own query to show and retry.
  void client.prefetchQuery({
    queryKey: chatKeys.agents,
    queryFn: () => chat.agentCatalog(),
    staleTime: 15_000,
  });
  void client.prefetchQuery({
    queryKey: chatKeys.models,
    queryFn: ({ signal }) => chat.models(signal),
    staleTime: 15_000,
  });
  if (!conversations) return;
  void client.prefetchInfiniteQuery({
    queryKey: chatKeys.list(FIRST_LIST),
    queryFn: ({ pageParam }) =>
      chat.conversations({
        ...FIRST_LIST,
        ...(pageParam ? { pageToken: pageParam } : {}),
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last: ConversationPage) => last.nextCursor ?? undefined,
  });
}

/**
 * Prefetches data for one signed-in person, plus the conversation list once the
 * realtime topic is `subscribed`. Later calls issue no request: the panel's own queries keep its
 * data current from then on.
 */
export function chatPanelPreloader(
  api: ApiClient,
): (subscribed: boolean) => void {
  let prefetched: 'none' | 'first' | 'all' = 'none';
  return (subscribed) => {
    const wanted = subscribed ? 'all' : 'first';
    if (prefetched !== 'all' && prefetched !== wanted) {
      prefetched = wanted;
      // The data first: a few small requests, which would otherwise queue behind the code's many files.
      prefetchChatPanelData(api, { conversations: subscribed });
    }
  };
}

function noop(): void {}

/** Starts loading the panel's code and data; a no-op outside the agents' layout or where the viewer may not chat. */
export const ChatPanelPreloadContext: Context<() => void> =
  createContext<() => void>(noop);

export function useChatPanelPreload(): () => void {
  return useContext(ChatPanelPreloadContext);
}
