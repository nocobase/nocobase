/** The keys of what the approval center reads, shared by its pages and by what refreshes them. */
import type { QueryClient } from '@tanstack/react-query';

export const COUNTS_QUERY_KEY = ['approvalFlows', 'tasks', 'counts'] as const;
export const TASKS_QUERY_KEY = ['approvalFlows', 'tasks', 'list'] as const;
export const MINE_QUERY_KEY = ['approvalFlows', 'documents', 'mine'] as const;
export const DOCUMENT_QUERY_KEY = ['approvalFlows', 'document'] as const;

/** Reads the open lists, the navigation and the open document again; what is not on screen is only marked stale. */
export function refreshApprovals(queryClient: QueryClient): void {
  for (const queryKey of [TASKS_QUERY_KEY, MINE_QUERY_KEY, DOCUMENT_QUERY_KEY])
    void queryClient.invalidateQueries({ queryKey });
}
