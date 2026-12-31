import { useApiClient, useClientApplication } from '@nocobase/app-client';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { FOUNDATION_NAMESPACE, FOUNDATION_PACKAGE } from '../shared/access.js';
import {
  isPluginPackageName,
  type FoundationPluginView,
  type FoundationPluginsMeta,
} from '../shared/plugins.js';

export interface FoundationPlugins {
  readonly data: readonly FoundationPluginView[];
  readonly meta: FoundationPluginsMeta;
}

/**
 * The plugins the browser application registers, or `undefined` when its runtime does not say. This plugin is always
 * among them while its page renders, which keeps the list from being empty: an empty list would drop out of the query
 * string and read on the server as not knowing at all.
 */
function clientPlugins(
  registered: readonly { readonly packageName: string }[] | undefined,
): string[] | undefined {
  if (!registered) return undefined;
  return [
    ...new Set([
      ...registered
        .map(({ packageName }) => packageName)
        .filter(isPluginPackageName),
      FOUNDATION_PACKAGE,
    ]),
  ];
}

export interface UsePluginsOptions {
  /**
   * `false` sends no request, such as for a viewer who may not see the plugins page: the API answers them 403.
   * Defaults to `true`.
   */
  readonly enabled?: boolean;
  /**
   * How long, in milliseconds, a list already read counts as current, so a page that only needs it in passing does not
   * read it again on every visit; a source checkout reads every plugin's manifest and the application's source for it.
   * Defaults to `0`: read again on every mount.
   */
  readonly staleTime?: number;
}

/**
 * Reads `GET /api/foundation/plugins`, telling the server which plugins this browser application registers: only the
 * browser knows that half of a registration.
 */
export function usePlugins(
  options: UsePluginsOptions = {},
): UseQueryResult<FoundationPlugins> {
  const api = useApiClient();
  const { runtime } = useClientApplication();
  const client = clientPlugins(runtime.registeredPlugins);
  return useQuery({
    queryKey: ['foundation', 'plugins', client],
    queryFn: ({ signal }) =>
      api.request<FoundationPlugins>({
        path: `${FOUNDATION_NAMESPACE}/plugins`,
        ...(client ? { query: { client } } : {}),
        signal,
      }),
    enabled: options.enabled ?? true,
    staleTime: options.staleTime ?? 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
