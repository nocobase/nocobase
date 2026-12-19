import { useCan } from '@nocobase/app-plugin-authorization/client';

import { ORGANIZATION_ACCESS } from '../../shared/access.js';

/** Whether the viewer may change departments and members; without it the pages are read-only. */
export function useCanManage(): boolean {
  return useCan(ORGANIZATION_ACCESS.manage).can;
}
