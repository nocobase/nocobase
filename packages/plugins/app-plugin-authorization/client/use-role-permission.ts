import { actionAccess } from '@nocobase/authorization/core';
import {
  LEGACY_ROLE_ACTIONS,
  ROLE_ACTIONS,
  ROLES_RESOURCE_ID,
  type RoleAction,
} from '../shared.js';
import { useCan } from './use-can.js';

/**
 * Whether the person may take a role administration action, checked as the role routes check it
 * (`actionAccess('authorization.roles', action)`). The former names (`read`, `update`) still work.
 */
export function useRolePermission(action: string): boolean {
  const name: string = LEGACY_ROLE_ACTIONS[action] ?? action;
  return useCan(
    Object.hasOwn(ROLE_ACTIONS, name)
      ? ROLE_ACTIONS[name as RoleAction]
      : actionAccess(ROLES_RESOURCE_ID, name),
  ).can;
}
