import {
  actionAccess,
  pageAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

/** The plugin's package name, which is also the namespace of its translations. */
export const CONFIG_PACKAGE = '@nocobase/app-plugin-config';

/** The page grant and the permission resource of Interface and appearance. */
export const APPEARANCE_PAGE = 'settings.appearance';
export const APPEARANCE_RESOURCE = 'config.appearance';

export const APPEARANCE_PAGE_ACCESS: AccessCheck<'page'> =
  pageAccess(APPEARANCE_PAGE);

export function appearanceAccess(
  action: 'read' | 'manage',
): AccessCheck<'resource'> {
  return actionAccess(APPEARANCE_RESOURCE, action);
}

/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: CONFIG_PACKAGE };
}
