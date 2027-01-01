import { notificationLocaleResolverToken } from '@nocobase/notification';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import { USER_LOCALE_PREFERENCE_KEY } from './locale.js';
import type { UserPreferencesService } from './service.js';

/**
 * Tells the notification plugin, when it is installed, the language each person chose, so `notify()` writes to everyone
 * in their own language. Notification remains optional for standalone Users hosts.
 */
export async function registerNotificationUserLocales(
  app: AppPluginApplication,
  preferences: () => Pick<UserPreferencesService, 'getForUsers'>,
): Promise<boolean> {
  app.container.instance(notificationLocaleResolverToken, {
    async resolve(userIds) {
      const found = new Map<string, string>();
      for (const [userId, value] of await preferences().getForUsers(
        userIds,
        USER_LOCALE_PREFERENCE_KEY,
      ))
        if (typeof value === 'string' && value.trim())
          found.set(userId, value.trim());
      return found;
    },
  });
  return true;
}
