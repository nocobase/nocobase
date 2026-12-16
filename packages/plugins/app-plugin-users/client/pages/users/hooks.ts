import { USERS_ACTIONS, userAction } from '../../../shared/access.js';
import { useCan } from '@nocobase/app-plugin-authorization/client';

export { useListData as useSettingsData } from '../../hooks/use-list-data.js';
export { usePageLeave as useSettingsLeave } from '../../hooks/use-page-leave.js';

/** The API enforces the record scope. The id is retained for existing consumers. */
export function useUserPermission(action: string, _id?: string): boolean {
  return useCan(USERS_ACTIONS[userAction(action)]).can;
}
