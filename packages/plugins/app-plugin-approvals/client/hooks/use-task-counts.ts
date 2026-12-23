/**
 * The header badge and the tab counts (ui.md section 2): `tasks/counts`, refreshed every 60 seconds while the window
 * is active and at once when an in-app notification arrives, which is how a new task announces itself. Both callers
 * render only for a signed-in person (the header action and the center are `auth: 'required'`), and the shell gives
 * every session a fresh query cache.
 */
import { useRealtimeTopic, type AppClientBadge } from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { TaskCounts } from '../lib/api.js';

export type { TaskCounts };
import { useApprovalApi } from './use-approval-api.js';

const IN_APP_TOPIC = 'notifications:in-app';

export const COUNTS_QUERY_KEY = ['approvalFlows', 'tasks', 'counts'] as const;

export function useTaskCounts(): TaskCounts | undefined {
  const api = useApprovalApi();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: COUNTS_QUERY_KEY,
    queryFn: () => api.counts(),
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
  useRealtimeTopic(IN_APP_TOPIC, () => {
    void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY });
  });
  return isError ? undefined : data;
}

/** What "Waiting for me" lists: the viewer's pending tasks and their own documents to revise. */
export function pendingCount(counts: TaskCounts): number {
  return (counts.pending ?? 0) + (counts.toRevise ?? 0);
}

/**
 * Everything waiting on the viewer: their pending tasks and the documents they are to revise plus, where an extension reports them, the vacant seats they
 * may fill (`delegatedVacant`).
 */
export function todoCount(counts: TaskCounts | undefined): number | undefined {
  if (!counts) return undefined;
  return pendingCount(counts) + (counts['delegatedVacant'] ?? 0);
}

/** The header action's and the center's main-menu badge: everything waiting on the viewer. */
export function useApprovalTodoBadge(): AppClientBadge | undefined {
  const total = todoCount(useTaskCounts());
  return total ? { count: total, tone: 'attention' } : undefined;
}

/** "Waiting for me" in the center's sidebar: the viewer's own pending tasks and documents to revise. */
export function usePendingBadge(): AppClientBadge | undefined {
  const counts = useTaskCounts();
  const total = counts && pendingCount(counts);
  return total ? { count: total, tone: 'attention' } : undefined;
}

/** "Copied to me" in the center's sidebar: the unread copies, as a neutral count. */
export function useCcUnreadBadge(): AppClientBadge | undefined {
  const counts = useTaskCounts();
  return counts?.ccUnread
    ? { count: counts.ccUnread, tone: 'default' }
    : undefined;
}
