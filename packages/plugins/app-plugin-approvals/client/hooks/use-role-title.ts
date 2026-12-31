import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { ROLES_KEY } from '../lib/management-api.js';
import { useManagementApi } from './use-management-api.js';

/**
 * A role's title by its key, from the roles the approval plugin lists; the key itself until they load or for a role
 * they do not list. `enabled` false sends no request, for a page that names no role.
 */
export function useRoleTitle(enabled = true): (key: string) => string {
  const { t } = useTranslation();
  const api = useManagementApi();
  const roles = useQuery({
    queryKey: ROLES_KEY,
    queryFn: () => api.roles(),
    enabled,
  });
  const list = useMemo(() => roles.data ?? [], [roles.data]);
  return useCallback(
    (key: string) => {
      const title = list.find((role) => role.key === key)?.title;
      if (!title) return key;
      if (typeof title === 'string') return title;
      return t(title.key, { ns: title.ns, defaultValue: key });
    },
    [list, t],
  );
}
