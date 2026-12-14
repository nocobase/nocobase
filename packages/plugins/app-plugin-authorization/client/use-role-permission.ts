import { PERMISSION_SETS } from '../shared.js';
import { useCan } from './use-can.js';

/** Use the same permission set actions as the role administration routes. */
export function useRolePermission(action: string): boolean {
  return useCan({ resource: PERMISSION_SETS, action }).can;
}
