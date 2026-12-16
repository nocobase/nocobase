import {
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
export interface PushWorkerOptions {
  title?: string;
  /** The notification's large image, relative to the worker scope. */
  icon?: string;
  /**
   * A monochrome image with a transparent background, relative to the worker scope. Android draws its alpha channel as
   * the small status bar and notification header icon; without one it shows the browser's icon there.
   */
  badge?: string;
}
export function workerSource(
  input: PushWorkerOptions & {
    /** The application's API root, such as `/main/api`, which renewed subscriptions are saved to. */
    api?: string;
  } = {},
): string {
  const options = {
    title: input.title ?? 'Notification',
    icon: input.icon,
    badge: input.badge,
    api: input.api,
  };
  return (
    `const options = ${JSON.stringify(options)};\n` +
    `/* global self: readonly, indexedDB: readonly, URL: readonly */
/* No fetch handler: this worker owns notifications, never offline page caching. */
self.addEventListener('install', (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
);

function target(path) {
  const scope = new URL(self.registration.scope);
  try {
    const url = new URL(path || scope.href, scope);
    return url.origin === scope.origin && url.pathname.startsWith(scope.pathname)
      ? url.href
      : scope.href;
  } catch {
    // A malformed URL opens the application home instead of breaking the click.
    return scope.href;
  }
}

/** Runs \`run\` on one object store of this scope's database, resolving with its request's result. */
function store(name, table, run) {
  if (typeof indexedDB === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const base = new URL(self.registration.scope).pathname;
    const opening = indexedDB.open(\`\${name}:\${base}\`, 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore(table, { keyPath: 'id' });
    opening.onerror = () => resolve(undefined);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction(table, 'readwrite');
      const request = run(tx.objectStore(table));
      tx.oncomplete = () => {
        db.close();
        resolve(request?.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve(undefined);
      };
    };
  });
}

function decodeKey(key) {
  const base64 = key.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(
    atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')),
    (char) => char.charCodeAt(0),
  );
}

function record(data) {
  return new Promise((resolve) => {
    const base = new URL(self.registration.scope).pathname;
    const opening = indexedDB.open(\`nocobase:push:\${base}\`, 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore('events', { keyPath: 'id' });
    opening.onerror = () => resolve();
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction('events', 'readwrite');
      const store = tx.objectStore('events');
      store.put({
        id: String(data.dedupeKey),
        at: Date.now(),
      });
      const request = store.getAll();
      request.onsuccess = () => {
        for (const old of request.result.sort((a, b) => b.at - a.at).slice(512))
          store.delete(old.id);
      };
      tx.oncomplete = tx.onerror = () => {
        db.close();
        resolve();
      };
    };
  });
}

/**
 * Records the badge's version and answers whether it is not older than the newest a push or page applied. Pages write
 * the same record through setAppBadge() in the client, so a count a page set also outranks an older push.
 */
function newest(data) {
  const version = data.badgeVersion;
  const scope = data.badgeScope;
  if (!Number.isSafeInteger(version) || version < 0 || typeof scope !== 'string' ||
      typeof indexedDB === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    const base = new URL(self.registration.scope).pathname;
    const opening = indexedDB.open(\`nocobase:push-badge-v2:\${base}\`, 1);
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
        if (request.result && (request.result.scope !== scope || request.result.version > version)) apply = false;
        else store.put({ id: 'badge', version, scope });
      };
      tx.oncomplete = () => {
        db.close();
        resolve(apply);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve(false);
      };
    };
  });
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      try {
        data = event.data?.json() ?? {};
      } catch {
        /* Display a safe fallback. */
      }
      if (data.dedupeKey) await record(data);
      // The installed app's icon badge follows the newest count the server read; browsers without badging ignore it.
      if (Number.isSafeInteger(data.badge) && data.badge >= 0 && (await newest(data))) {
        await (data.badge > 0
          ? self.navigator?.setAppBadge?.(data.badge)
          : self.navigator?.clearAppBadge?.()
        )?.catch(() => undefined);
        // An open page reads the count again and sets it, since a page may have read a newer count than this push.
        for (const client of await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        }))
          client.postMessage({ kind: 'webPush.badge' });
      }
      // WebKit requires a user-visible notification for every Push, including a foreground race.
      await self.registration.showNotification(String(data.title || options.title), {
        tag: String(data.dedupeKey || 'web-push'),
        body: String(data.body || ''),
        ...(options.icon ? { icon: new URL(options.icon, self.registration.scope).href } : {}),
        ...(options.badge ? { badge: new URL(options.badge, self.registration.scope).href } : {}),
        data: { url: target(data.url) },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = target(event.notification.data?.url);
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const scope = self.registration.scope;
      const existing = windows.find((client) => client.url.startsWith(scope));
      if (!existing) {
        await self.clients.openWindow(url);
        return;
      }
      // Focus first: the click's permission to focus can expire while a slow navigation loads.
      await existing.focus().catch(() => undefined);
      try {
        await existing.navigate(url);
      } catch {
        // Only a window this worker controls can be navigated; a page loaded before it or by a forced reload is not.
        existing.postMessage({ kind: 'webPush.navigate', url });
      }
    })(),
  );
});

/**
 * The browser renewed or dropped the subscription on its own. Subscribe again with the key the page used and move the
 * remembered device to the new endpoint, keeping its ID, name and paused state. The server accepts that only for the
 * device's own person signed in with this browser's session: after an account switch, or once the device was
 * removed, the renewal stops, the new subscription is dropped and the remembered details are forgotten. Any other
 * failure leaves the details marked pending, so the settings page sends the subscription again when it next opens.
 */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const device = await store('nocobase:push-device', 'device', (devices) =>
        devices.get('current'),
      );
      if (!device?.deviceId || !options.api) return;
      // Until the server confirms the new endpoint, the page's next check sends this browser's subscription again.
      await store('nocobase:push-device', 'device', (devices) =>
        devices.put({ ...device, pending: true }),
      );
      const subscription =
        event.newSubscription ??
        (await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeKey(device.key),
        }));
      const response = await fetch(
        new URL(\`\${options.api.replace(/\\/+$/, '')}/webPush/subscriptions\`, self.location.origin),
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name: device.name,
            locale: device.locale,
            replaces: device.deviceId,
            subscription: subscription.toJSON(),
          }),
        },
      );
      if ([401, 403, 404].includes(response.status)) {
        await subscription.unsubscribe?.()?.catch?.(() => undefined);
        await store('nocobase:push-device', 'device', (devices) => devices.delete('current'));
        return;
      }
      if (!response.ok) return;
      const saved = (await response.json())?.data;
      if (typeof saved?.id !== 'string') return;
      await store('nocobase:push-device', 'device', (devices) =>
        devices.put({ ...device, deviceId: saved.id, pending: false }),
      );
      // An open page updates which device is this browser.
      for (const client of await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      }))
        client.postMessage({
          kind: 'webPush.device',
          base: self.registration.scope.replace(self.location.origin, ''),
          userId: device.userId,
          id: saved.id,
        });
    })().catch(() => undefined),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.kind === 'webPush.logout')
    event.waitUntil(
      (async () => {
        await (
          await self.registration.pushManager.getSubscription()
        )?.unsubscribe();
        for (const notification of await self.registration.getNotifications())
          notification.close();
        // The next account starts without this one's icon count, badge revision or device details.
        await self.navigator?.clearAppBadge?.()?.catch(() => undefined);
        await store('nocobase:push-badge-v2', 'state', (state) => state.delete('badge'));
        await store('nocobase:push-device', 'device', (devices) => devices.delete('current'));
      })(),
    );
});
`
  );
}
export function createWorkerRoutes(
  options: PushWorkerOptions = {},
): AppRouteContribution<AppPluginApplication> {
  return defineRootRoutes<AppPluginApplication>((app) => {
    const router = new Hono();
    const api = app.config.get<string>('app.publicApiUrl');
    router.get('/push-worker.js', (context) => {
      context.header('Content-Type', 'application/javascript; charset=utf-8');
      context.header('Cache-Control', 'no-cache');
      return context.body(workerSource({ ...options, api }));
    });
    return router;
  });
}
