/**
 * React Query hooks over the inbox API, for an application that renders its own inbox. They use the nearest
 * `QueryClientProvider`, keep every query under `inboxKeys.all`, and apply mutations optimistically before settling
 * with a refetch.
 */
import {
  realtimeClientToken,
  createRealtimeRefresh,
  refreshRealtimeQueries,
  useRealtimeReadiness,
  watchReadiness,
  useApiClient,
  useService,
} from '@nocobase/app-client';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type Query,
  type QueryClient,
  type QueryKey,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import {
  fetchInbox,
  fetchUnreadByCategory,
  fetchUnreadCount,
  markInboxRead,
  mutateInboxItem,
  type InboxItem,
  type InboxCategoryCount,
  type InboxListResponse,
  type InboxMutationAction,
} from '../api.js';
import {
  IN_APP_NOTIFICATION_REALTIME_TOPIC,
  type InAppNotificationRealtimeEvent,
} from '../../shared/realtime.js';
import { INBOX_PAGE_SIZE, inboxKeys, type InboxListFilters } from './keys.js';

/** The pages `useInboxItems` has loaded. */
export type InboxPages = InfiniteData<InboxListResponse, string | undefined>;

/** What `useInboxActions` returns. Both calls reject when the server refuses; the cache is restored first. */
export interface InboxActions {
  /** Marks one message read or unread, returning it, or deletes it, returning nothing. */
  mark(id: string, action: InboxMutationAction): Promise<InboxItem | undefined>;
  /** Marks every message read, returning how many changed. */
  readAll(): Promise<number>;
  /** Whether a call is in flight. */
  readonly pending: boolean;
}

/**
 * The viewer's messages, newest first, one page of `pageSize` at a time; `fetchNextPage()` loads the next. `filters`
 * narrows them on the server to one category or the unread ones.
 */
export function useInboxItems(
  pageSize: number = INBOX_PAGE_SIZE,
  filters: InboxListFilters = {},
): UseInfiniteQueryResult<InboxPages> {
  const client = useApiClient();
  const ready = useInboxReadiness();
  return useInfiniteQuery({
    enabled: ready,
    queryKey: inboxKeys.page(pageSize, filters),
    queryFn: ({ pageParam, signal }) =>
      fetchInbox(
        client,
        {
          pageSize,
          ...(filters.category ? { category: filters.category } : {}),
          ...(filters.unreadOnly ? { unreadOnly: true } : {}),
          ...(pageParam ? { pageToken: pageParam } : {}),
        },
        signal,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextPageToken,
    placeholderData: keepPreviousData,
    // `useInboxRefresh` reads every inbox query once when the browser comes back online.
    refetchOnReconnect: false,
  });
}

/** How many of the viewer's messages are unread. */
export function useInboxUnreadCount(): UseQueryResult<number> {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const ready = useInboxReadiness();
  return useQuery({
    enabled: ready,
    queryKey: inboxKeys.unread,
    queryFn: async ({ signal }) => {
      const before = pushedCounts.get(queryClient);
      const count = await fetchUnreadCount(client, signal);
      // A count pushed while this read was in flight is newer than the answer; keep the pushed one.
      return pushedCounts.get(queryClient) === before
        ? count
        : (queryClient.getQueryData<number>(inboxKeys.unread) ?? count);
    },
    retry: false,
    staleTime: 30_000,
    refetchOnReconnect: false,
  });
}

/** How many of the viewer's messages are unread in each category. */
export function useInboxUnreadByCategory(): UseQueryResult<
  readonly InboxCategoryCount[]
> {
  const client = useApiClient();
  const ready = useInboxReadiness();
  return useQuery({
    enabled: ready,
    queryKey: inboxKeys.unreadByCategory,
    queryFn: async ({ signal }) =>
      (await fetchUnreadByCategory(client, signal)).categories,
    retry: false,
    staleTime: 30_000,
    refetchOnReconnect: false,
  });
}

interface Snapshot {
  readonly entries: ReadonlyArray<readonly [QueryKey, unknown]>;
}

async function snapshot(queryClient: QueryClient): Promise<Snapshot> {
  await queryClient.cancelQueries({ queryKey: inboxKeys.all });
  return { entries: queryClient.getQueriesData({ queryKey: inboxKeys.all }) };
}

function restore(queryClient: QueryClient, saved: Snapshot | undefined): void {
  for (const [key, data] of saved?.entries ?? [])
    queryClient.setQueryData(key, data);
}

function findItem(queryClient: QueryClient, id: string): InboxItem | undefined {
  for (const [, data] of queryClient.getQueriesData<InboxPages>({
    queryKey: inboxKeys.items,
  })) {
    for (const page of data?.pages ?? []) {
      const item = page.data.find((candidate) => candidate.id === id);
      if (item) return item;
    }
  }
  return undefined;
}

function patchPages(
  queryClient: QueryClient,
  patch: (items: readonly InboxItem[]) => readonly InboxItem[],
): void {
  queryClient.setQueriesData<InboxPages>(
    { queryKey: inboxKeys.items },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({ ...page, data: patch(page.data) })),
      },
  );
}

function withReadAt(item: InboxItem, readAt: string | undefined): InboxItem {
  const { readAt: _previous, ...rest } = item;
  return readAt ? { ...rest, readAt } : rest;
}

/** Marks, deletes and reads all, updating the cached list and count at once and refetching both once settled. */
export function useInboxActions(): InboxActions {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const settle = (): Promise<void> =>
    queryClient.invalidateQueries({ queryKey: inboxKeys.all });

  const mark = useMutation({
    mutationKey: inboxKeys.mark,
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: InboxMutationAction;
    }): Promise<InboxItem | undefined> => mutateInboxItem(client, id, action),
    onMutate: async ({ id, action }): Promise<Snapshot> => {
      const saved = await snapshot(queryClient);
      const current = findItem(queryClient, id);
      const now = new Date().toISOString();
      patchPages(queryClient, (items) =>
        action === 'delete'
          ? items.filter((item) => item.id !== id)
          : items.map((item) =>
              item.id === id
                ? withReadAt(
                    item,
                    action === 'read' ? (item.readAt ?? now) : undefined,
                  )
                : item,
            ),
      );
      if (current) {
        const wasUnread = !current.readAt;
        const delta =
          wasUnread && action !== 'unread'
            ? -1
            : !wasUnread && action === 'unread'
              ? 1
              : 0;
        if (delta !== 0)
          queryClient.setQueryData<number>(inboxKeys.unread, (count) =>
            count === undefined ? count : Math.max(0, count + delta),
          );
      }
      return saved;
    },
    onError: (_error, _variables, saved) => restore(queryClient, saved),
    onSettled: settle,
  });

  const readAll = useMutation({
    mutationFn: (): Promise<number> => markInboxRead(client),
    onMutate: async (): Promise<Snapshot> => {
      const saved = await snapshot(queryClient);
      const now = new Date().toISOString();
      patchPages(queryClient, (items) =>
        items.map((item) => (item.readAt ? item : withReadAt(item, now))),
      );
      queryClient.setQueryData<number>(inboxKeys.unread, (count) =>
        count === undefined ? count : 0,
      );
      return saved;
    },
    onError: (_error, _variables, saved) => restore(queryClient, saved),
    onSettled: settle,
  });

  const markAsync = mark.mutateAsync;
  const readAllAsync = readAll.mutateAsync;
  const pending = mark.isPending || readAll.isPending;
  return useMemo(
    () => ({
      mark: (id, action) => markAsync({ id, action }),
      readAll: () => readAllAsync(),
      pending,
    }),
    [markAsync, readAllAsync, pending],
  );
}

/** Sources wait for their own topics as well as the native inbox topic. */
export function useInboxReadiness(
  extraTopics: readonly string[] = [],
): boolean {
  return useRealtimeReadiness([
    IN_APP_NOTIFICATION_REALTIME_TOPIC,
    ...extraTopics,
  ]);
}

/** Marks each unread count pushed into a client, so a read that started before the push cannot overwrite it. */
const pushedCounts = new WeakMap<QueryClient, object>();

/** The inbox queries a pushed unread count leaves to refresh: the lists and the counts per category. */
function isListQuery(query: Query): boolean {
  const part = query.queryKey[2];
  return part === inboxKeys.items[2] || part === inboxKeys.unreadByCategory[2];
}

const refreshOwners = new WeakMap<
  QueryClient,
  Map<string, { count: number; close: () => void }>
>();

/**
 * Keeps the inbox queries current from realtime events: a message arrives, is read or deleted, or the realtime
 * connection reopens. An event carrying the unread count sets the count without reading it and refreshes only the
 * lists and the counts per category, which costs nothing while none is open. Focusing the window reads nothing; only
 * while the connection is unavailable does a page becoming visible read stale queries again. `extraTopics` are
 * further realtime topics whose events refresh it too, such as an application's own topic for what it adds to each
 * message.
 */
export function useInboxRefresh(extraTopics: readonly string[] = []): void {
  const realtime = useService(realtimeClientToken);
  const queryClient = useQueryClient();
  const topics = [
    ...new Set([IN_APP_NOTIFICATION_REALTIME_TOPIC, ...extraTopics]),
  ]
    .sort()
    .join('\n');
  useEffect(() => {
    let owners = refreshOwners.get(queryClient);
    if (!owners) {
      owners = new Map();
      refreshOwners.set(queryClient, owners);
    }
    let shared = owners.get(topics);
    if (!shared) {
      // One scheduler, so a batch of events and a reconnection read each query once. A read is narrowed to the lists
      // only when every request since the last one came from an event that carried the unread count; anything else,
      // such as coming back online or a retry after a failed read, reads everything.
      let next: 'lists' | 'all' | undefined;
      const scheduled = createRealtimeRefresh(async (signal) => {
        const lists = next === 'lists';
        next = undefined;
        try {
          await refreshRealtimeQueries(
            queryClient,
            lists
              ? { queryKey: inboxKeys.all, predicate: isListQuery }
              : { queryKey: inboxKeys.all },
            signal,
          );
        } catch (error) {
          next = lists ? (next ?? 'lists') : 'all';
          throw error;
        }
      });
      const requestAll = (): void => {
        next = 'all';
        scheduled.request();
      };
      const requestLists = (): void => {
        next ??= 'lists';
        scheduled.request();
      };
      // The scheduler reads once by itself when the browser comes back online; that read must include the count.
      const wakeOnline = (): void => {
        next = 'all';
      };
      // Without a working connection no event arrives, so a visible page reads stale queries again.
      let fallback = false;
      const wakeFallback = (): void => {
        if (!fallback || document.visibilityState === 'hidden') return;
        void queryClient.refetchQueries({
          queryKey: inboxKeys.all,
          type: 'active',
          stale: true,
        });
      };
      const barrier = watchReadiness(realtime, topics.split('\n'), {
        onRecovery: () => {
          fallback = false;
          next = 'all';
          scheduled.retry();
        },
        onPending: () => {
          fallback = false;
        },
        onFallback: () => {
          fallback = true;
        },
        onEvent: (topic, event) => {
          if (topic !== IN_APP_NOTIFICATION_REALTIME_TOPIC) {
            requestAll();
            return;
          }
          const payload = event.payload as Partial<
            Record<keyof InAppNotificationRealtimeEvent, unknown>
          > | null;
          if (payload?.kind !== 'inbox.changed') return;
          const count = payload.unreadCount;
          if (typeof count !== 'number' || !Number.isFinite(count)) {
            requestAll();
            return;
          }
          pushedCounts.set(queryClient, {});
          queryClient.setQueryData<number>(
            inboxKeys.unread,
            Math.max(0, count),
          );
          requestLists();
        },
      });

      document.addEventListener('visibilitychange', wakeFallback);
      window.addEventListener('online', wakeOnline);
      shared = {
        count: 0,
        close: () => {
          barrier.close();
          document.removeEventListener('visibilitychange', wakeFallback);
          window.removeEventListener('online', wakeOnline);
          scheduled.close();
        },
      };
      owners.set(topics, shared);
    }
    shared.count++;
    return () => {
      if (--shared.count === 0) {
        shared.close();
        owners.delete(topics);
      }
    };
  }, [realtime, queryClient, topics]);
}
