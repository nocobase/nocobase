import { useApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { unsubscribeDevice } from '@nocobase/app-plugin-notification-web-push/client';
import { useHref } from 'react-router';

/**
 * Before signing out, removes this browser's push device so the next person here does not receive the previous one's
 * notifications, and clears the app icon badge. It never stops the sign-out: a device the server no longer has, an
 * unreachable server or a browser without push all just continue.
 */
export function useForgetPushDevice(): () => Promise<void> {
  const api = useApiClient();
  const { session } = useAuthentication();
  const base = useHref('/');
  const userId = session?.user.id;
  return async () => {
    if (!userId) return;
    try {
      await unsubscribeDevice(api, base, userId);
    } catch {
      // The browser side is already cleaned up; the server row expires with the subscription.
    }
  };
}
