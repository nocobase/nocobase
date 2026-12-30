import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { FUNCTIONS_KEY } from '../lib/management-api.js';
import { useManagementApi } from './use-management-api.js';

/** A function's title by its name, or the name itself until they load. `enabled` false sends no request. */
export function useFunctionTitle(enabled: boolean): (name: string) => string {
  const api = useManagementApi();
  const { data } = useQuery({
    queryKey: FUNCTIONS_KEY,
    queryFn: () => api.functions(),
    enabled,
  });
  const titles = useMemo(
    () => new Map(data?.map((item) => [item.name, item.title])),
    [data],
  );
  return useCallback((name: string) => titles.get(name) || name, [titles]);
}
