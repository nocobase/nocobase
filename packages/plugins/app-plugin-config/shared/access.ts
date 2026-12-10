/**
 * What this plugin offers to be granted: one settings item, `config.application`. `read` lists the configuration and
 * node status; `update` writes the configuration store and requests restarts. Root holds both.
 */

/** The plugin's package name, which is also the namespace of its translations. */
export const CONFIG_PACKAGE = '@nocobase/app-plugin-config';

/** The first path segment of every route this plugin serves under `/api`, and the `domain` of its errors. */
export const CONFIG_NAMESPACE = 'config';

export const CONFIG_SETTINGS_ID = 'config.application';

/** The permission workspace subsection (under administration) the settings item is listed in, shared with Plugins. */
export const SYSTEM_SECTION = 'system';

export type ConfigAccessAction = 'read' | 'update';

/** «Application configuration · View» or «· Change». */
export function configAccess(action: ConfigAccessAction): {
  readonly resource: { readonly type: 'settings'; readonly id: string };
  readonly action: ConfigAccessAction;
} {
  return { resource: { type: 'settings', id: CONFIG_SETTINGS_ID }, action };
}

/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: CONFIG_PACKAGE };
}
