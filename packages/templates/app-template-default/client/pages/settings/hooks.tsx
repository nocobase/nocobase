/** Compatibility entry for prepared settings pages and application-owned consumers. */
export { useListData as useSettingsData } from '#hooks/use-list-data';

export { useUserPermission } from '@nocobase/app-plugin-users/client';
export { useRolePermission } from '@nocobase/app-plugin-authorization/client';

/** Leave protection is owned by the shell while page Effects are suspended. */
export { usePageLeave as useSettingsLeave } from '../../routing/route-leave-boundary.js';
