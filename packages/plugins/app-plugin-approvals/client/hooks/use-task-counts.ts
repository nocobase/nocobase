/**
 * The header badge and the tab counts (ui.md section 2): `tasks/counts`, refreshed every 60 seconds while the window
 * is active and at once when an in-app notification arrives, which is how a new task announces itself. A new
 * notification also reads the open lists and the open document again, because a document can change without changing any
 * count. Both callers
 * render only for a signed-in person (the header action and the center are `auth: 'required'`), and the shell gives
 * every session a fresh query cache.
 */
import {
  useApiClient,
  useRealtimeTopic,
  type AppClientBadge,
} from '@nocobase/app-client';
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { COUNTS_QUERY_KEY, refreshApprovals } from '../lib/query-keys.js';
import { fetchTaskCounts, type TaskCounts } from '../lib/task-counts.js';

export { COUNTS_QUERY_KEY };
export type { TaskCounts };

const IN_APP_TOPIC = 'notifications:in-app';

// The header, the sidebar and the open list all hear one notification; they answer it with one refresh.
const answering = new WeakSet<QueryClient>();

function answerNotification(
  queryClient: QueryClient,
  change: string | undefined,
): void {
  if (answering.has(queryClient)) return;
  answering.add(queryClient);
  queueMicrotask(() => answering.delete(queryClient));
  void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY });
  // Reading or deleting a notification changes no document.
  if (change === undefined || change === 'created')
    refreshApprovals(queryClient);
}

export function useTaskCounts(): TaskCounts | undefined {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: COUNTS_QUERY_KEY,
    queryFn: () => fetchTaskCounts(client),
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
  useRealtimeTopic<{ readonly change?: string } | undefined>(
    IN_APP_TOPIC,
    ({ payload }) => answerNotification(queryClient, payload?.change),
  );
  return isError ? undefined : data;
}

/**
 * Everything waiting on the viewer: their pending tasks and the documents they are to revise plus, where an extension
 * reports them, the vacant seats they may fill (`delegatedVacant`).
 */
export function todoCount(counts: TaskCounts | undefined): number | undefined {
  if (!counts) return undefined;
  return (
    (counts.pending ?? 0) +
    (counts.toRevise ?? 0) +
    (counts['delegatedVacant'] ?? 0)
  );
}

/** The header action's and the center's main-menu badge: everything waiting on the viewer. */
export function useApprovalTodoBadge(): AppClientBadge | undefined {
  const total = todoCount(useTaskCounts());
  return total ? { count: total, tone: 'attention' } : undefined;
}

/** "Waiting for me" as a menu entry: the viewer's own pending tasks. */
export function usePendingBadge(): AppClientBadge | undefined {
  const total = useTaskCounts()?.pending;
  return total ? { count: total, tone: 'attention' } : undefined;
}

/** "Started by me" as a menu entry: the documents that came back to the viewer. */
export function useReturnedBadge(): AppClientBadge | undefined {
  const total = useTaskCounts()?.toRevise;
  return total ? { count: total, tone: 'attention' } : undefined;
}

/** "Copied to me" as a menu entry: the unread copies, as a neutral count. */
export function useCcUnreadBadge(): AppClientBadge | undefined {
  const counts = useTaskCounts();
  return counts?.ccUnread
    ? { count: counts.ccUnread, tone: 'default' }
    : undefined;
}
