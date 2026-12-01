import { useAuthorizationRevision } from '@nocobase/app-plugin-authorization/client';
import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import type { Me } from '../../shared/members.js';
import { pmKeys } from '../api/keys.js';
import { usePmApi } from './use-pm-api.js';

/**
 * The signed-in user and what they may do (`GET /api/projects/me`). Refetched when their permissions change, so controls
 * follow a role change without a reload. Undefined while loading.
 */
export function useViewer(): Me | undefined {
  return useViewerQuery().data;
}

/** The same request as `useViewer`, with its state: for a page that must tell waiting from failing and retry. */
export function useViewerQuery(): UseQueryResult<Me> {
  return useQuery(useViewerOptions());
}

/** Reads the signed-in user even after the asking component went away; a request in flight is shared. */
export function useFetchViewer(): () => Promise<Me> {
  const client = useQueryClient();
  const options = useViewerOptions();
  return useCallback(() => client.fetchQuery(options), [client, options]);
}

function useViewerOptions(): {
  queryKey: readonly unknown[];
  queryFn: () => Promise<Me>;
  staleTime: number;
} {
  const api = usePmApi();
  const revision = useAuthorizationRevision();
  return useMemo(
    () => ({
      queryKey: [...pmKeys.me, revision],
      queryFn: () => api.me(),
      staleTime: 60_000,
    }),
    [api, revision],
  );
}
