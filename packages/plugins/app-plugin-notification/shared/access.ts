import {
  actionAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';
/**
 * What this plugin offers to be granted: the `notification` settings item. `read` shows the channels, notification
 * templates and the delivery log under System settings › Messages › Notifications; `manage` adds test sends and retries;
 * `configure` adds changing channels and runtime settings, secrets included.
 * Page access is separate from these API operations. A person's own notification preferences and inbox only need a
 * signed-in account.
 */

/** The namespace of the plugin's wording, in its locales. */
export const NOTIFICATION_ACCESS_NAMESPACE =
  '@nocobase/app-plugin-notification';

export const NOTIFICATION_SETTINGS_ID = 'notification' as const;

export const NOTIFICATION_SETTINGS_ACTIONS = [
  'read',
  'manage',
  'configure',
] as const;

export type NotificationSettingsAction =
  (typeof NOTIFICATION_SETTINGS_ACTIONS)[number];

export function notificationAccess(
  action: NotificationSettingsAction,
): AccessCheck<'resource'> {
  return actionAccess(NOTIFICATION_SETTINGS_ID, action);
}
export const NOTIFICATION_SETTINGS_RESOURCE: AccessCheck<'resource'>['resource'] =
  notificationAccess('read').resource;
