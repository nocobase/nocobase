import {
  type AccessCheck,
  actionAccess,
  pageAccess,
} from '@nocobase/authorization/core';

export const USERS_PAGE: AccessCheck<'page'> = pageAccess('settings.users');
export const USERS_ACTIONS: Readonly<
  Record<UsersAction, AccessCheck<'resource'>>
> = {
  view: actionAccess('users', 'view'),
  invite: actionAccess('users', 'invite'),
  create: actionAccess('users', 'create'),
  edit: actionAccess('users', 'edit'),
  delete: actionAccess('users', 'delete'),
  disable: actionAccess('users', 'disable'),
  enable: actionAccess('users', 'enable'),
  assignRole: actionAccess('users', 'assignRole'),
  resetPassword: actionAccess('users', 'resetPassword'),
  revokeSessions: actionAccess('users', 'revokeSessions'),
} as const;

export type UsersAction =
  (typeof legacyUserActions)[keyof typeof legacyUserActions];

/** Keep existing extensions that use the original hook or route kit working. */
export const legacyUserActions = {
  read: 'view',
  invite: 'invite',
  create: 'create',
  update: 'edit',
  delete: 'delete',
  disable: 'disable',
  enable: 'enable',
  'assign-role': 'assignRole',
  'reset-password': 'resetPassword',
  'revoke-sessions': 'revokeSessions',
} as const;

export function userAction(name: string): UsersAction {
  if (Object.hasOwn(legacyUserActions, name))
    return legacyUserActions[name as keyof typeof legacyUserActions];
  if (Object.hasOwn(USERS_ACTIONS, name)) return name as UsersAction;
  throw new TypeError('Unknown user action');
}
