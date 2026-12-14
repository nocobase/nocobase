import {
  actionAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

/** The plugin's package name, which is also the namespace of its translations. */
export const CONFIG_PACKAGE = '@nocobase/app-plugin-config';

/** The first path segment of every route this plugin serves under `/api`, and the `domain` of its errors. */
export const CONFIG_NAMESPACE = 'config';

export const CONFIG_SETTINGS_ID = 'config.application';

export type ConfigAccessAction = 'read' | 'manage';
export function configAccess(
  action: ConfigAccessAction,
): AccessCheck<'resource'> {
  return actionAccess(CONFIG_SETTINGS_ID, action);
}
/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: CONFIG_PACKAGE };
}
