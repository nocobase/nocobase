import type { AppClientBadge } from '@nocobase/app-client';
import { useEffect, useMemo } from 'react';

import { useInboxRefresh, useInboxUnreadCount } from '../inbox/index.js';
import { useInboxSource } from '../inbox-page/extensions.js';
import { useInboxPending } from '../inbox-page/source.js';

/** What waits on the viewer, summed over the registered pending sources' categories. */
export function usePendingTotal(): number {
  const source = useInboxSource();
  const pending = useInboxPending(source).data;
  return useMemo(
    () =>
      Object.values(pending ?? {}).reduce(
        (sum, count) => sum + (Number.isFinite(count) && count > 0 ? count : 0),
        0,
      ),
    [pending],
  );
}

/**
 * The header badge: what waits on the viewer (`attention`) when anything does, else the unread count. It also keeps
 * every inbox query fresh over realtime, since it runs for as long as the person is signed in.
 */
export function useInboxBadge(): AppClientBadge | undefined {
  const source = useInboxSource();
  useInboxRefresh(source.refreshTopics);
  const pending = usePendingTotal();
  const unread = useInboxUnreadCount().data ?? 0;
  if (pending > 0) return { count: pending, tone: 'attention' };
  return unread > 0 ? { count: unread } : undefined;
}

/**
 * The header badge hook, which also hands the unread count to `appBadge` whenever it changes, so an installed app's
 * icon can show it, such as Web Push's `setAppBadge`. Without `appBadge` it is `useInboxBadge`.
 */
export function createInboxBadge(
  appBadge?: (count: number) => void,
): () => AppClientBadge | undefined {
  if (!appBadge) return useInboxBadge;
  return function useInboxBadgeWithAppIcon() {
    const badge = useInboxBadge();
    const unread = useInboxUnreadCount().data;
    useEffect(() => {
      if (unread !== undefined) appBadge(unread);
    }, [unread]);
    return badge;
  };
}
