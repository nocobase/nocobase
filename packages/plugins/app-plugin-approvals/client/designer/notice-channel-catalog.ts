import { useApiClient } from '@nocobase/app-client';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { errorStatus } from '../lib/errors.js';

/** Enabled, user-reachable notification channel families configured in the system. */
export function useNoticeChannelCatalog(): UseQueryResult<string[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['approvalFlows', 'noticeChannelCatalog'],
    // The page offers Retry, so a failure shows soon rather than after a long wait.
    retry: 1,
    // An administrator may have switched channels on another page or in another tab.
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    queryFn: async () => {
      try {
        const { data } = await api.request<{
          data: { channelTypes: string[] };
        }>({
          path: 'notifications/preferences',
        });
        return data.channelTypes;
      } catch (error) {
        if (errorStatus(error) === 404) return [];
        throw error;
      }
    },
  });
}
