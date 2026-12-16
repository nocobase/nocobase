import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useHref } from 'react-router';

import {
  currentDevice,
  deviceKey,
  notificationPermission,
  pushBase,
  subscribePermission,
  type PushDevice,
} from '../browser.js';

/**
 * Why this browser cannot turn push on, most fundamental first: the server has no push channel, the browser cannot do
 * Web Push (or the page is not on HTTPS), iOS only allows it from the Home Screen app, or the person blocked
 * notifications for this site.
 */
export type PushBlocker = 'unconfigured' | 'unsupported' | 'ios' | 'denied';

export interface PushState {
  readonly api: ApiClient;
  readonly base: string;
  readonly userId: string;
  readonly devices: UseQueryResult<PushDevice[]>;
  /** The server's public key; `null` when no push channel is configured. */
  readonly key: UseQueryResult<string | null>;
  readonly blocker: PushBlocker | null;
  /** This browser's device id, when it subscribed. */
  readonly current: string | null;
  /** Whether this browser's device is among the person's devices. */
  readonly registered: boolean;
}

/** The person's push devices and what this browser can do, shared by the devices section and the status tile. */
export function usePush(): PushState {
  const api = useApiClient();
  const { session } = useAuthentication();
  const userId = session!.user.id;
  const base = pushBase(useHref('/'));
  const devices = useQuery({
    queryKey: ['push-devices', userId],
    queryFn: async () =>
      (
        await api.request<{ data: PushDevice[] }>({
          path: `webPush/subscriptions`,
        })
      ).data,
  });
  const key = useQuery({
    queryKey: ['push-key', userId],
    queryFn: async () =>
      (
        await api.request<{ data: { publicKey: string | null } }>({
          path: `webPush/key`,
        })
      ).data.publicKey,
  });
  const permission = useSyncExternalStore(
    subscribePermission,
    notificationPermission,
    () => null,
  );
  const supported =
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;
  const ios =
    /iPad|iPhone|iPod/u.test(navigator.userAgent) ||
    (/Macintosh/u.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [standalone] = useState(
    () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
  );
  const blocker: PushBlocker | null =
    key.isSuccess && !key.data
      ? 'unconfigured'
      : !supported
        ? 'unsupported'
        : ios && !standalone
          ? 'ios'
          : permission === 'denied'
            ? 'denied'
            : null;
  const queryClient = useQueryClient();
  // Follows this browser's device as it changes after the page rendered: the worker kept another device after renewing,
  // a check forgot a device removed elsewhere, or another tab turned push on or off.
  const followDevice = useCallback(
    (changed: () => void) => {
      const refresh = () => {
        changed();
        void queryClient.invalidateQueries({
          queryKey: ['push-devices', userId],
        });
      };
      const onStorage = (event: StorageEvent) => {
        if (event.key === deviceKey(base, userId)) refresh();
      };
      window.addEventListener('nocobase:push-device', refresh);
      window.addEventListener('storage', onStorage);
      return () => {
        window.removeEventListener('nocobase:push-device', refresh);
        window.removeEventListener('storage', onStorage);
      };
    },
    [base, queryClient, userId],
  );
  const current = useSyncExternalStore(
    followDevice,
    () => currentDevice(base, userId),
    () => null,
  );
  return {
    api,
    base,
    userId,
    devices,
    key,
    blocker,
    current,
    registered: !!devices.data?.some((row) => row.id === current),
  };
}
