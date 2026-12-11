// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/preferences.ts: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
import {
  PERSONAL_SETTINGS_ROUTE_PATH,
  useHasRoute,
} from '@nocobase/app-client';

/**
 * The route id of Personal settings › Account › Notifications, which `@nocobase/app-plugin-notification` registers
 * unless the application turns its `preferencesPage` off (`NOTIFICATION_ROUTE_IDS.preferences` there).
 */
export const NOTIFICATION_PREFERENCES_ROUTE_ID =
  '@nocobase/app-plugin-notification:notificationPreferences';

/** Where the viewer sets which notifications reach them, or null when the application has no such page. */
export function useNotificationPreferencesPath(): string | null {
  return useHasRoute(NOTIFICATION_PREFERENCES_ROUTE_ID)
    ? `${PERSONAL_SETTINGS_ROUTE_PATH}/notifications`
    : null;
}
