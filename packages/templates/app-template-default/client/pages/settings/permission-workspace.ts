import type { PermissionWorkspaceSelection } from '@nocobase/app-plugin-authorization/client/settings';

/**
 * @deprecated The role editor lists the businesses the server registers with `authz.resources.define`, so an
 * application no longer keeps a selection here. This empty selection stays until applications and commercial plugins
 * that still import it as system-permissions.ts have moved. Do not add entries.
 */
export const permissionWorkspaceSelection: PermissionWorkspaceSelection = {
  business: [],
};
