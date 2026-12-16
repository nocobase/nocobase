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
  /**
   * Set while this browser's subscription changed and the server has not confirmed the device's new endpoint, such as
   * when the save after a key change failed offline. The next check sends it again even though the key matches.
   */
  readonly pending?: boolean;
}
function deviceStore<T>(
  base: string,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const opening = indexedDB.open(`nocobase:push-device:${pushBase(base)}`, 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore('device', { keyPath: 'id' });
    opening.onerror = () => resolve(undefined);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction('device', 'readwrite');
      const request = run(tx.objectStore('device'));
      tx.oncomplete = () => {
        db.close();
        resolve(request ? request.result : undefined);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve(undefined);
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
/** The device details this browser keeps for the worker, if any. */
export function storedDevice(base: string): Promise<StoredDevice | undefined> {
  return deviceStore<StoredDevice | undefined>(
    base,
    (store) => store.get('current') as IDBRequest<StoredDevice | undefined>,
  );
}

function saveSubscription(
  api: Pick<ApiClient, 'request'>,
  subscription: PushSubscription,
  input: { name: string; locale: string; replaces?: string | null },
): Promise<PushDevice> {
  return api
    .request<{ data: PushDevice }>({
      method: 'POST',
      path: 'webPush/subscriptions',
      json: {
        name: input.name,
        locale: input.locale,
        ...(input.replaces ? { replaces: input.replaces } : {}),
        subscription: subscription.toJSON(),
      },
    })
    .then(({ data }) => data);
}
const reason = (error: unknown) =>
  error instanceof ApiClientError ? error.reason : undefined;

/**
 * Turns push on for the signed-in person when they ask to: subscribes this browser and saves it on the server. This is
 * the only path that may add a device. Each refusal the save can meet is handled once, in the order the server checks
 * them: when the device it replaces was removed meanwhile (`PUSH_MISSING`), the browser becomes a new device; when the
 * browser's subscription belongs to another account that used this browser before (`PUSH_OWNED`), it subscribes the
 * browser afresh, which gives it a new endpoint the person owns, and still replaces the person's device when it exists.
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
  },
): Promise<PushDevice> {
  let replaces = input.replaces ?? null;
  if (replaces)
    await storeDevice(input.base, {
      userId: input.userId,
      deviceId: replaces,
      name: input.name,
      locale: input.locale,
      key: input.publicKey,
      pending: true,
    });
  let subscription = await subscribeBrowser(registration, input.publicKey);
  let renewed = false;
  let device: PushDevice | undefined;
  while (!device) {
    try {
      device = await saveSubscription(api, subscription, {
        ...input,
        replaces,
      });
    } catch (error) {
      if (reason(error) === 'PUSH_MISSING' && replaces) {
        // The device was removed meanwhile: the person asked for push, so this browser becomes a new one, and there
        // is no device left to send again.
        replaces = null;
        await storeDevice(input.base, null);
        rememberDevice(input.base, input.userId, null);
      } else if (reason(error) === 'PUSH_OWNED' && !renewed) {
        // Another account that used this browser owns its subscription: subscribe afresh for this person.
        renewed = true;
        subscription = await subscribeBrowser(registration, input.publicKey, {
          renew: true,
        });
      } else throw error;
    }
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
 * Checks that this browser's push subscription still matches the server's key, exists, reached the server and was
 * last made for this person's device, and renews the person's device in place when it does not, such as after the
 * server's VAPID key changed, a save that failed offline, or another account turning push on in this browser. It never asks for permission and never adds a device: without permission or a remembered device it
 * does nothing, and when the server refuses the device as missing or not the caller's (`403`/`404`, such as after it
 * was removed elsewhere or another tab switched account) it stops and forgets the device on this browser. A save that
 * fails otherwise is rethrown and sent again by the next check. Answers whether it contacted the server.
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
  const stored = await storedDevice(input.base);
  // The browser last subscribed for another account or device, such as when another person turned push on here
  // without signing out first: its subscription may be theirs, so the server decides whose it is.
  const mismatch =
    stored !== undefined &&
    (stored.userId !== input.userId || stored.deviceId !== input.deviceId);
  const pending = stored?.pending === true && !mismatch;
  const existing = await registration.pushManager.getSubscription();
  const keyMatches =
    !!existing &&
    sameKey(existing.options.applicationServerKey, decodeKey(input.publicKey));
  if (!pending && !mismatch && keyMatches) return false;
  const details = {
    userId: input.userId,
    deviceId: input.deviceId,
    name: input.name,
    locale: input.locale,
    key: input.publicKey,
  };
  // Recorded before the browser's subscription changes, so a save that never arrives is sent again next time. While
  // the subscription stays as it is, another account's details are left alone until the server settles who owns it.
  if (!keyMatches) await storeDevice(input.base, { ...details, pending: true });
  const subscription = await subscribeBrowser(registration, input.publicKey);
  let saved: PushDevice;
  try {
    saved = await saveSubscription(api, subscription, {
      ...input,
      replaces: input.deviceId,
    });
  } catch (error) {
    if (
      error instanceof ApiClientError &&
      (error.status === 403 || error.status === 404)
    ) {
      // Never another person's device, and never a new one: only the person turning push on adds a device.
      await subscription.unsubscribe().catch(() => false);
      await storeDevice(input.base, null);
      rememberDevice(input.base, input.userId, null);
      return true;
    }
    throw error;
  }
  // The server keeps the person's other device that already has this endpoint, and answers with its ID.
  await storeDevice(input.base, { ...details, deviceId: saved.id });
  if (saved.id !== input.deviceId)
    rememberDevice(input.base, input.userId, saved.id);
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
