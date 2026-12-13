import { actionAccess } from '@nocobase/authorization/core/access';
import { useCan } from '@nocobase/app-plugin-authorization/client';

/** Compatibility entry for prepared settings pages and application-owned consumers. */
export { useListData as useSettingsData } from '#hooks/use-list-data';

export { useUserPermission } from '@nocobase/app-plugin-users/client';
export function useRolePermission(action: string) {
  const operation =
    action === 'read' ? 'view' : action === 'update' ? 'edit' : action;
  return useCan(actionAccess('authorization.roles', operation)).can;
}

/** Leave protection is owned by the shell while page Effects are suspended. */
export { usePageLeave as useSettingsLeave } from '../../routing/route-leave-boundary.js';
