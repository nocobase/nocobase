import {
  ROLE_ACTIONS,
  type RoleAction,
  useCan,
} from '@nocobase/app-plugin-authorization/client';

// The former names of role administration actions, for pages prepared before roles became a resource.
const LEGACY: Readonly<Record<string, RoleAction>> = {
  read: 'view',
  update: 'edit',
};

/** Compatibility entry for prepared settings pages and application-owned consumers. */
export { useListData as useSettingsData } from '#hooks/use-list-data';

export { useUserPermission } from '@nocobase/app-plugin-users/client';
export function useRolePermission(action: RoleAction | 'read' | 'update') {
  return useCan(ROLE_ACTIONS[LEGACY[action] ?? (action as RoleAction)]).can;
}

/** Leave protection is owned by the shell while page Effects are suspended. */
export { usePageLeave as useSettingsLeave } from '../../routing/route-leave-boundary.js';
