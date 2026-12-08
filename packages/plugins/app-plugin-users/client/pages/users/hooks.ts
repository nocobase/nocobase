import { useCan } from '@nocobase/app-plugin-authorization/client';

export { useListData as useSettingsData } from '../../hooks/use-list-data.js';
export { usePageLeave as useSettingsLeave } from '../../hooks/use-page-leave.js';

/**
 * Whether the viewer may perform `action` (such as `create`, `update`, `assign-role`, `disable`) on the user `id`, or on
 * users in general when `id` is omitted.
 */
export function useUserPermission(action: string, id: string = '*'): boolean {
  return useCan({ resource: { type: 'user', id }, action }).can;
}
