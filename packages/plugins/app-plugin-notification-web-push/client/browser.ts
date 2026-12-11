import type { ApiClient } from '@nocobase/app-client';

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
/** Opens a clicked notification's target in a window the worker could not navigate itself. */
function listenForNavigation(container: ServiceWorkerContainer): void {
  if (listening.has(container)) return;
  listening.add(container);
  container.addEventListener('message', (event) => {
    const data = event.data as { kind?: unknown; url?: unknown } | null;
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
export async function unsubscribeDevice(
  api: Pick<ApiClient, 'request'>,
  base: string,
  userId: string,
): Promise<void> {
  const id = currentDevice(base, userId);
  if (id)
    await api.request({
      method: 'DELETE',
      path: `webPush/subscriptions/${encodeURIComponent(id)}`,
    });
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration(
      pushBase(base),
    );
    await (await registration?.pushManager?.getSubscription())?.unsubscribe();
    registration?.active?.postMessage({
      kind: 'webPush.logout',
    });
    for (const notification of (await registration?.getNotifications?.()) ?? [])
      notification.close();
  }
  rememberDevice(base, userId, null);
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
