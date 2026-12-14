/** The namespace this plugin's catalogues are registered under: its package name. */
export const AUTHORIZATION_NAMESPACE: string =
  '@nocobase/app-plugin-authorization';

export const AUTHORIZATION_PERMISSIONS_CHANGED_TOPIC =
  'authorization:permissions-changed';

export const AUTHORIZATION_GLOBAL_PERMISSIONS_CHANGED_TOPIC =
  'authorization:permissions-changed:global';

export const PERMISSION_SETS = {
  type: 'settings',
  id: 'authorization.permission-sets',
} as const;
