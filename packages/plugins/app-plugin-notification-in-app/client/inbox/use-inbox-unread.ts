/**
 * What the header's inbox button keeps running on every page of the application: the unread count and the realtime
 * refresh of the inbox queries. The hooks only an open inbox needs are in `use-inbox.ts`.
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
  useQuery,
  useQueryClient,
  type Query,
  type QueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  IN_APP_NOTIFICATION_REALTIME_TOPIC,
  type InAppNotificationRealtimeEvent,
} from '../../shared/realtime.js';
import { fetchUnreadCount } from '../unread-count.js';
import { inboxKeys } from './keys.js';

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
