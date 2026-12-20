import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { useMemo } from 'react';

import { managementApi, type ManagementApi } from '../lib/management-api.js';

/**
 * A set of requests bound to the host's API client, the same object while the client stays. `factory` must keep its
 * identity across renders, as a module-level function does.
 */
export function useClientApi<T>(factory: (client: ApiClient) => T): T {
  const client = useApiClient();
  return useMemo(() => factory(client), [client, factory]);
}

export function useManagementApi(): ManagementApi {
  return useClientApi(managementApi);
}
