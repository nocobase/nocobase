import type { PermissionWorkspaceSelection } from '@nocobase/app-plugin-authorization/client/settings';

/**
 * Optional compatibility hook for application-owned business objects. Built-in resources
 * declare their operations and page links on the server. Applications with custom layouts
 * can pass this selection to the authorization plugin's workspace option.
 */
export const permissionWorkspaceSelection: PermissionWorkspaceSelection = {
  business: [],
};
