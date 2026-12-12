import { ApiClientError, type ApiClient } from '@nocobase/app-client';

export interface PushDevice {
  id: string;
  name: string;
  locale: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
export const pushBase = (base: string): string =>
  `${base.replace(/\/+$/u, '')}/`;
export const deviceKey = (base: string, userId: string): string =>
  `nocobase:push:${pushBase(base)}:${userId}`;
export function currentDevice(base: string, userId: string): string | null {
  try {
    return localStorage.getItem(deviceKey(base, userId));
  } catch {
    return null;
  }
}
export function rememberDevice(
  base: string,
  userId: string,
  id: string | null,
): void {
  try {
    if (id) localStorage.setItem(deviceKey(base, userId), id);
    else localStorage.removeItem(deviceKey(base, userId));
  } catch {
    /* Preferences still work when browser storage is unavailable. */
  }
  window.dispatchEvent(new Event('nocobase:push-device'));
}
const listening = new WeakSet<ServiceWorkerContainer>();
/**
 * Follows the push worker's messages for as long as the page is open: opens a clicked notification's target in a
 * window the worker could not navigate itself, and remembers the device the worker re-registered after the browser
 * renewed its subscription. Mounted when the plugin starts, so a click works before the person opens the settings.
 */
export function listenForNavigation(
  container: ServiceWorkerContainer | undefined = typeof navigator ===
  'undefined'
    ? undefined
    : navigator.serviceWorker,
): void {
  if (!container || listening.has(container)) return;
  listening.add(container);
  container.addEventListener('message', (event) => {
    const data = event.data as {
      kind?: unknown;
      url?: unknown;
      base?: unknown;
      userId?: unknown;
      id?: unknown;
    } | null;
    if (
      data?.kind === 'webPush.device' &&
      typeof data.base === 'string' &&
      typeof data.userId === 'string' &&
      typeof data.id === 'string'
    ) {
      rememberDevice(data.base, data.userId, data.id);
      return;
    }
    if (data?.kind !== 'webPush.navigate' || typeof data.url !== 'string')
      return;
    const url = new URL(data.url, window.location.href);
    if (url.origin === window.location.origin) window.location.assign(url.href);
  });
}
export function registerWorker(
  base: string,
): Promise<ServiceWorkerRegistration> {
  base = pushBase(base);
  listenForNavigation(navigator.serviceWorker);
  return navigator.serviceWorker.register(`${base}push-worker.js`, {
    scope: base,
    updateViaCache: 'none',
  });
}

/** The VAPID public key's bytes; base64url drops the padding `atob` needs. */
export function decodeKey(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-/gu, '+').replace(/_/gu, '/');
  return Uint8Array.from(
    atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')),
    (char) => char.charCodeAt(0),
  );
}

/** Waits for the worker to activate, or fails rather than leaving the subscribe button spinning. */
export function workerReady(
  timeout = 10_000,
): Promise<ServiceWorkerRegistration> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('The push worker did not start in time.')),
      timeout,
    );
    navigator.serviceWorker.ready.then(
      (registration) => {
        clearTimeout(timer);
        resolve(registration);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

function sameKey(
  current: ArrayBuffer | null | undefined,
  key: Uint8Array,
): boolean {
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return (
    bytes.length === key.length && bytes.every((byte, i) => byte === key[i])
  );
}

/**
 * This browser's push subscription for the server's current key. A subscription made for an earlier key, after the
 * server's VAPID key changed, is replaced, since the push service would refuse pushes signed with the new one.
 */
export async function subscribeBrowser(
  registration: ServiceWorkerRegistration,
  publicKey: string,
  { renew = false }: { renew?: boolean } = {},
): Promise<PushSubscription> {
  const key = decodeKey(publicKey);
  const existing = await registration.pushManager.getSubscription();
  if (existing && !renew && sameKey(existing.options.applicationServerKey, key))
    return existing;
  await existing?.unsubscribe();
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
}

/** What the worker needs to re-register this browser when the browser renews its subscription on its own. */
interface StoredDevice {
  readonly userId: string;
  /** The server device this browser is; the worker renews this one in place, never another. */
  readonly deviceId: string;
  readonly name: string;
  readonly locale: string;
  readonly key: string;
}
function deviceStore(
  base: string,
  run: (store: IDBObjectStore) => void,
): Promise<void> {
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    const opening = indexedDB.open(`nocobase:push-device:${pushBase(base)}`, 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore('device', { keyPath: 'id' });
    opening.onerror = () => resolve();
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction('device', 'readwrite');
      run(tx.objectStore('device'));
      tx.oncomplete =
        tx.onerror =
        tx.onabort =
          () => {
            db.close();
            resolve();
          };
    };
  });
}
/** Keeps the signed-in person's device details for the worker; `null` forgets them at sign-out. */
export async function storeDevice(
  base: string,
  device: StoredDevice | null,
): Promise<void> {
  await deviceStore(base, (store) => {
    if (device) store.put({ id: 'current', ...device });
    else store.delete('current');
  });
}

/**
 * Subscribes this browser for the signed-in person and saves it on the server. When the browser's subscription
 * belongs to another account that used this browser before (`PUSH_OWNED`), it subscribes the browser afresh, which
 * gives it a new endpoint the person owns.
 */
export async function subscribeDevice(
  api: Pick<ApiClient, 'request'>,
  registration: ServiceWorkerRegistration,
  input: {
    base: string;
    userId: string;
    publicKey: string;
    name: string;
    locale: string;
    /** The person's device this browser already is, renewed in place to keep its ID and paused state. */
    replaces?: string | null;
    /** Subscribe the browser anew even when its subscription matches the key, such as when the browser lost it. */
    renew?: boolean;
  },
): Promise<PushDevice> {
  const save = async (
    subscription: PushSubscription,
    replaces: string | null | undefined,
  ) =>
    (
      await api.request<{ data: PushDevice }>({
        method: 'POST',
        path: 'webPush/subscriptions',
        json: {
          name: input.name,
          locale: input.locale,
          ...(replaces ? { replaces } : {}),
          subscription: subscription.toJSON(),
        },
      })
    ).data;
  const reason = (error: unknown) =>
    error instanceof ApiClientError ? error.reason : undefined;
  let subscription = await subscribeBrowser(registration, input.publicKey, {
    renew: input.renew,
  });
  let device: PushDevice;
  try {
    device = await save(subscription, input.replaces);
  } catch (error) {
    if (reason(error) === 'PUSH_MISSING' && input.replaces)
      // The device was removed meanwhile: this browser becomes a new one.
      device = await save(subscription, null);
    else if (reason(error) === 'PUSH_OWNED') {
      // Another account that used this browser owns its subscription: subscribe afresh for this person.
      subscription = await subscribeBrowser(registration, input.publicKey, {
        renew: true,
      });
      device = await save(subscription, null);
    } else throw error;
  }
  rememberDevice(input.base, input.userId, device.id);
  await storeDevice(input.base, {
    userId: input.userId,
    deviceId: device.id,
    name: input.name,
    locale: input.locale,
    key: input.publicKey,
  });
  return device;
}

/**
 * Checks that this browser's push subscription still matches the server's key and exists, and renews the person's
 * device in place when it does not, such as after the server's VAPID key changed. It never asks for permission:
 * without it, or without a remembered device, it does nothing. Answers whether it renewed.
 */
export async function verifyDevice(
  api: Pick<ApiClient, 'request'>,
  input: {
    base: string;
    userId: string;
    deviceId: string;
    publicKey: string;
    name: string;
    locale: string;
  },
): Promise<boolean> {
  if (
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted' ||
    !('serviceWorker' in navigator)
  )
    return false;
  const registration = await navigator.serviceWorker.getRegistration(
    pushBase(input.base),
  );
  if (!registration) return false;
  const existing = await registration.pushManager.getSubscription();
  if (
    existing &&
    sameKey(existing.options.applicationServerKey, decodeKey(input.publicKey))
  )
    return false;
  await subscribeDevice(api, registration, {
    ...input,
    replaces: input.deviceId,
  });
  return true;
}

/**
 * Removes this browser's device: deletes it on the server, then always unsubscribes the browser, closes its
 * notifications, clears the icon badge and forgets the device, even when the server request fails. A device the
 * server no longer has (`404`/`410`) counts as removed; any other server failure, or no answer within `timeout`, is
 * rethrown after the local cleanup, so a caller signing out can ignore it. Each local step runs even if another fails.
 */
export async function unsubscribeDevice(
  api: Pick<ApiClient, 'request'>,
  base: string,
  userId: string,
  { timeout = 5_000 }: { timeout?: number } = {},
): Promise<void> {
  const id = currentDevice(base, userId);
  let failure: Error | undefined;
  const settle = async (step: () => Promise<unknown>) => {
    try {
      await step();
    } catch {
      // Each cleanup step runs on its own: one failing must not leave the others undone.
    }
  };
  if (id)
    try {
      // A server that never answers must not hold the sign-out.
      await api.request({
        method: 'DELETE',
        path: `webPush/subscriptions/${encodeURIComponent(id)}`,
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      if (!(
        error instanceof ApiClientError &&
        (error.status === 404 || error.status === 410)
      ))
        failure = error instanceof Error ? error : new Error(String(error));
    }
  const registration =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? await navigator.serviceWorker
          .getRegistration(pushBase(base))
          .catch(() => undefined)
      : undefined;
  await settle(async () =>
    (await registration?.pushManager?.getSubscription())?.unsubscribe(),
  );
  await settle(async () =>
    registration?.active?.postMessage({ kind: 'webPush.logout' }),
  );
  await settle(async () => {
    for (const notification of (await registration?.getNotifications?.()) ?? [])
      notification.close();
  });
  await settle(() => storeDevice(base, null));
  await settle(() => clearBadge(base));
  rememberDevice(base, userId, null);
  if (failure) throw failure;
}

/** Clears the icon badge and forgets its newest revision, so the next account's counts are not held back. */
async function clearBadge(base: string): Promise<void> {
  if (typeof indexedDB !== 'undefined')
    await new Promise<void>((resolve) => {
      const opening = indexedDB.open(
        `nocobase:push-badge-v2:${pushBase(base)}`,
        1,
      );
      opening.onupgradeneeded = () =>
        opening.result.createObjectStore('state', { keyPath: 'id' });
      opening.onerror = () => resolve();
      opening.onsuccess = () => {
        const db = opening.result;
        const tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').delete('badge');
        tx.oncomplete =
          tx.onerror =
          tx.onabort =
            () => {
              db.close();
              resolve();
            };
      };
    });
  await setAppBadge(base, 0);
}

/**
 * Records a badge version in the store the push worker uses, and answers whether it is not older than the newest a
 * page or push applied. A page also establishes which scope the worker may update.
 */
function newestBadge(
  base: string,
  version: number,
  scope: string,
): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    const opening = indexedDB.open(
      `nocobase:push-badge-v2:${pushBase(base)}`,
      1,
    );
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore('state', { keyPath: 'id' });
    opening.onerror = () => resolve(false);
    opening.onsuccess = () => {
      const db = opening.result;
      let apply = true;
      const tx = db.transaction('state', 'readwrite');
      const store = tx.objectStore('state');
      const request = store.get('badge');
      request.onsuccess = () => {
        const stored = request.result as
          { version: number; scope: string } | undefined;
        if (stored?.scope === scope && stored.version > version) apply = false;
        else store.put({ id: 'badge', version, scope });
      };
      tx.oncomplete = () => {
        db.close();
        resolve(apply);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        resolve(false);
      };
    };
  });
}

/**
 * Shows a count on the installed app's icon, or clears it at zero. Ordered counts use the application's
 * durable revision and scope, which the page shares with Push. Without a revision it applies immediately,
 * as when clearing after sign-out.
 */
export async function setAppBadge(
  base: string,
  count: number,
  version?: number,
  scope = '',
): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('setAppBadge' in navigator))
    return false;
  if (
    version !== undefined &&
    (!Number.isSafeInteger(version) ||
      version < 0 ||
      !(await newestBadge(base, version, scope)))
  )
    return false;
  await (
    count > 0 ? navigator.setAppBadge(count) : navigator.clearAppBadge()
  ).catch(() => undefined);
  return true;
}

/** A name for this browser such as `Chrome · macOS`, from its user agent, for a device the person did not name. */
export function defaultDeviceName(
  agent: string = typeof navigator === 'undefined' ? '' : navigator.userAgent,
  touchPoints: number = typeof navigator === 'undefined'
    ? 0
    : navigator.maxTouchPoints,
): string {
  const browser = /Edg(?:e|A|iOS)?\//u.test(agent)
    ? 'Edge'
    : /OPR\//u.test(agent)
      ? 'Opera'
      : /Firefox\/|FxiOS\//u.test(agent)
        ? 'Firefox'
        : /Chrome\/|CriOS\//u.test(agent)
          ? 'Chrome'
          : /Safari\//u.test(agent)
            ? 'Safari'
            : 'Browser';
  const system = /iPhone/u.test(agent)
    ? 'iPhone'
    : /iPad/u.test(agent)
      ? 'iPad'
      : /Android/u.test(agent)
        ? 'Android'
        : /Macintosh|Mac OS X/u.test(agent)
          ? // iPadOS reports itself as a Mac, but has a touch screen.
            touchPoints > 1
            ? 'iPad'
            : 'macOS'
          : /Windows/u.test(agent)
            ? 'Windows'
            : /CrOS/u.test(agent)
              ? 'ChromeOS'
              : /Linux/u.test(agent)
                ? 'Linux'
                : null;
  return system ? `${browser} · ${system}` : browser;
}

const permissionListeners = new Set<() => void>();

/** Whether the person blocked notifications for this site; `null` where the browser has no notifications. */
export function notificationPermission(): NotificationPermission | null {
  return typeof Notification === 'undefined' ? null : Notification.permission;
}

/** Calls `listener` whenever this page asked for or re-checked the notification permission. */
export function subscribePermission(listener: () => void): () => void {
  permissionListeners.add(listener);
  return () => {
    permissionListeners.delete(listener);
  };
}

/** Tells every part of the page showing the notification permission to read it again. */
export function permissionChanged(): void {
  for (const listener of permissionListeners) listener();
}
