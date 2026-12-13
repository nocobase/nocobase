import { actionAccess } from '@nocobase/authorization/core';
import {
  LEGACY_ROLE_ACTIONS,
  ROLE_ACTIONS,
  ROLES_RESOURCE_ID,
  type RoleAction,
} from '../../shared.js';
import { useCan } from '../use-can.js';

/** Reads a settings list or record, refreshing it when its data changes. */
export { useListData as useSettingsData } from '#hooks/use-list-data';

export function useUserPermission(action: string, id = '*'): boolean {
  return useCan({ resource: { type: 'user', id }, action }).can;
}
/** Whether the person may take a role administration action; the former names (`read`, `update`) still work. */
export function useRolePermission(action: string): boolean {
  const name: string = LEGACY_ROLE_ACTIONS[action] ?? action;
  return useCan(
    Object.hasOwn(ROLE_ACTIONS, name)
      ? ROLE_ACTIONS[name as RoleAction]
      : actionAccess(ROLES_RESOURCE_ID, name),
  ).can;
}

/** Asks before leaving a form with unsaved changes. */
export { usePageLeave as useSettingsLeave } from './use-page-leave.js';
