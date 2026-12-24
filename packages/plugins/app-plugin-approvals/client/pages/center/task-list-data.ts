/** What the approval center's lists and its sidebar share besides components: their queries and the search. */
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { ApprovalTaskGroups } from '../../../shared/views.js';
import { useApprovalApi } from '#hooks/use-approval-api';
import type { useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { MINE_QUERY_KEY, TASKS_QUERY_KEY } from './shared.js';

export const PAGE_SIZE = 20;

const GROUPS_QUERY_KEY = [...TASKS_QUERY_KEY, 'groups'] as const;

/** The approvals under each source; refreshed with the lists when the counts change (`useRefreshOnCounts`). */
export function useTaskGroups(): ApprovalTaskGroups | undefined {
  const { i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { data } = useQuery({
    queryKey: [...GROUPS_QUERY_KEY, i18n.language],
    queryFn: () => api.taskGroups(i18n.language),
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });
  return data;
}

// The sidebar and the open list both watch the counts; one change refreshes them once.
const seenCounts = new WeakMap<QueryClient, string>();

/**
 * The header counts are how a new task, copy, vacant seat or handled task announces itself (polled, and at
 * once on an in-app notification). When they change, the navigation and the open list are read again with their
 * filters, the loaded pages included.
 */
export function useRefreshOnCounts(
  counts: ReturnType<typeof useTaskCounts>,
): void {
  const queryClient = useQueryClient();
  const revision = counts ? JSON.stringify(counts) : undefined;
  useEffect(() => {
    if (revision === undefined) return;
    const previous = seenCounts.get(queryClient);
    seenCounts.set(queryClient, revision);
    if (previous === undefined || previous === revision) return;
    void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: MINE_QUERY_KEY });
  }, [revision, queryClient]);
}

/** A list's search by title or number. */
export interface ListSearchState {
  readonly q: string;
  readonly setQ: (value: string) => void;
  /** Changes when the search is cleared from outside its box, which then starts empty. */
  readonly resetKey: number;
  readonly clear: () => void;
}

export function useListSearch(): ListSearchState {
  const [q, setQ] = useState('');
  const [resetKey, setResetKey] = useState(0);
  return {
    q,
    setQ,
    resetKey,
    clear: () => {
      setQ('');
      setResetKey((key) => key + 1);
    },
  };
}
