/** The usage report of the page's query, shared by the page header's export and the usage view. */
import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { UsageGroupBy, UsageReport } from '../../../shared/reports.js';
import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import type { UsageParams } from './use-usage-params.js';

export function useUsageReport(
  params: UsageParams,
  options: {
    readonly groupBy?: UsageGroupBy;
    readonly from?: string;
    readonly to?: string;
    readonly enabled?: boolean;
  } = {},
): UseQueryResult<UsageReport> {
  const api = useAgentsApi();
  const query = {
    ...params,
    ...(options.groupBy ? { groupBy: options.groupBy } : {}),
    ...(options.from ? { from: options.from } : {}),
    ...(options.to ? { to: options.to } : {}),
  };
  return useQuery<UsageReport>({
    queryKey: agentsKeys.usage(query),
    queryFn: () => api.usage(query),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}
