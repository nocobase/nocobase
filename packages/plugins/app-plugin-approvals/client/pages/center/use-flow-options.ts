import { useQuery } from '@tanstack/react-query';

import { useApprovalApi } from '#hooks/use-approval-api';
import type { ApprovalFlowCard } from '../../../shared/views.js';

export const STARTABLE_QUERY_KEY = ['approvalFlows', 'startable'] as const;

/**
 * The approvals the viewer may start: the start page's cards, and the names the lists' approval filter falls back to.
 * `enabled: false` reads nothing.
 */
export function useStartableFlows({
  enabled = true,
}: { readonly enabled?: boolean } = {}): {
  flows: readonly ApprovalFlowCard[] | undefined;
  loading: boolean;
  failed: boolean;
  retry: () => void;
} {
  const api = useApprovalApi();
  const query = useQuery({
    queryKey: STARTABLE_QUERY_KEY,
    queryFn: () => api.startable(),
    staleTime: 30_000,
    enabled,
  });
  return {
    flows: query.data,
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
  };
}
