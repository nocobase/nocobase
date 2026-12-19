import {
  actionAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

/** The plugin's package name, which is also the namespace of its translations. */
export const FOUNDATION_PACKAGE = '@nocobase/app-plugin-foundation';

/** The first path segment of every route this plugin serves under `/api`, and the `domain` of its errors. */
export const FOUNDATION_NAMESPACE = 'foundation';

/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: FOUNDATION_PACKAGE };
}

export const PLUGINS_SETTINGS_ID = 'foundation.plugins';

export const PLUGINS_ACCESS: AccessCheck<'resource'> = actionAccess(
  PLUGINS_SETTINGS_ID,
  'read',
);
