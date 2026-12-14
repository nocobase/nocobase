import {
  type AccessCheck,
  actionAccess,
  pageAccess,
} from '@nocobase/authorization/core';

/** The namespace this plugin's catalogues are registered under: its package name. */
export const AUTHORIZATION_NAMESPACE: string =
  '@nocobase/app-plugin-authorization';

export const AUTHORIZATION_PERMISSIONS_CHANGED_TOPIC =
  'authorization:permissions-changed';

export const AUTHORIZATION_GLOBAL_PERMISSIONS_CHANGED_TOPIC =
  'authorization:permissions-changed:global';

/** The page id of System settings › Roles & permissions › Roles, which stored page grants refer to. */
export const ROLES_PAGE_ID = 'settings.roles';
/** The resource id of role administration, the first argument of `actionAccess`. */
export const ROLES_RESOURCE_ID = 'authorization.roles';

/** The actions of role administration. Every one is for people only; the writes are high risk. */
export type RoleAction = 'view' | 'create' | 'edit' | 'delete' | 'assign';

/** Opening the Roles page. */
export const ROLES_PAGE: AccessCheck<'page'> = pageAccess(ROLES_PAGE_ID);

/** The role administration actions as access checks. */
export const ROLE_ACTIONS: Readonly<
  Record<RoleAction, AccessCheck<'resource'>>
> = Object.freeze({
  view: actionAccess(ROLES_RESOURCE_ID, 'view'),
  create: actionAccess(ROLES_RESOURCE_ID, 'create'),
  edit: actionAccess(ROLES_RESOURCE_ID, 'edit'),
  delete: actionAccess(ROLES_RESOURCE_ID, 'delete'),
  assign: actionAccess(ROLES_RESOURCE_ID, 'assign'),
});

/** The role administration actions the former `settings:authorization.permission-sets` item named, by old name. */
export const LEGACY_ROLE_ACTIONS: Readonly<Record<string, RoleAction>> =
  Object.freeze({
    read: 'view',
    create: 'create',
    update: 'edit',
    delete: 'delete',
    assign: 'assign',
  });

/**
 * @deprecated The former settings item of role administration, kept as an alias of the `authorization.roles` resource
 * for code that still names it.
 */
export const PERMISSION_SETS = {
  type: 'settings',
  id: 'authorization.permission-sets',
} as const;
