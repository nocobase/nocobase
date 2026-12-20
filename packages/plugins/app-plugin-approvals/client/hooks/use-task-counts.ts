/**
 * The header badge and the tab counts (ui.md section 2): `tasks/counts`, refreshed every 60 seconds while the window
 * is active and at once when an in-app notification arrives, which is how a new task announces itself. Both callers
 * render only for a signed-in person (the header action and the center are `auth: 'required'`), and the shell gives
 * every session a fresh query cache.
 */
import { useRealtimeTopic, type AppClientBadge } from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { TaskCounts } from '../lib/api.js';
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

export function useApprovalTodoBadge(): AppClientBadge | undefined {
  const counts = useTaskCounts();
  return counts?.pending
    ? { count: counts.pending, tone: 'attention' }
    : undefined;
}
