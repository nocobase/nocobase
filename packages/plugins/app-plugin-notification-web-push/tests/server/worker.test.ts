import { workerSource, type PushWorkerOptions } from '../../server/worker.js';
import { memoryIndexedDB } from '../fixtures/memory-indexeddb.js';
import vm from 'node:vm';
import { expect, it, vi } from 'vitest';

async function seedDevice(storage: ReturnType<typeof memoryIndexedDB>) {
  const opening = storage.open('nocobase:push-device:/nested/app/') as {
    result: {
      transaction(name: string): {
        objectStore(): { put(value: object): unknown };
      };
    };
    onupgradeneeded?: () => void;
    onsuccess?: () => void;
  };
  await new Promise<void>((resolve) => {
    opening.onupgradeneeded = () =>
      (
        opening.result as unknown as {
          createObjectStore(name: string): void;
        }
      ).createObjectStore('device');
    opening.onsuccess = () => {
      opening.result.transaction('device').objectStore().put({
        id: 'current',
        userId: 'alice',
        deviceId: 'laptop',
        name: 'Work laptop',
        locale: 'en-US',
        key: 'AQAB',
      });
      resolve();
    };
  });
}

async function worker(
  storage?: ReturnType<typeof memoryIndexedDB>,
  options: PushWorkerOptions & { api?: string } = { title: 'Application' },
  fetch: typeof globalThis.fetch = vi.fn(),
) {
  const handlers = new Map<string, (event: unknown) => void>();
  const existing = {
    url: 'https://app.example.test/nested/app/dashboard',
    navigate: vi.fn(async (_url: string): Promise<unknown> => undefined),
    focus: vi.fn(async () => undefined),
    postMessage: vi.fn(),
  };
  const clients = {
    claim: vi.fn(),
    matchAll: vi.fn(async () => [existing]),
    openWindow: vi.fn(),
  };
  const subscription = { unsubscribe: vi.fn(async () => true) };
  const renewed = {
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/new' }),
  };
  const registration = {
    scope: 'https://app.example.test/nested/app/',
    showNotification: vi.fn(async () => undefined),
    getNotifications: vi.fn(async () => []),
    pushManager: {
      getSubscription: vi.fn(async () => subscription),
      subscribe: vi.fn(async (_options: object) => renewed),
    },
  };
  const navigator = {
    setAppBadge: vi.fn(async (_count: number) => undefined),
    clearAppBadge: vi.fn(async () => undefined),
  };
  const self = {
    navigator,
    registration,
    location: { origin: 'https://app.example.test' },
    clients,
    addEventListener: (name: string, handler: (event: unknown) => void) =>
      handlers.set(name, handler),
  };
  const indexedDB = {
    open: () => {
      const request: { onerror?: () => void } = {};
      queueMicrotask(() => request.onerror?.());
      return request;
    },
  };
  vm.runInNewContext(workerSource(options), {
    self,
    URL,
    atob,
    fetch,
    indexedDB: storage ?? indexedDB,
  });
  const dispatch = async (kind: string, extra: object) => {
    let complete: Promise<void> | undefined;
    handlers.get(kind)!({
      ...extra,
      waitUntil: (value: Promise<void>) => {
        complete = value;
      },
    });
    await complete;
  };
  return {
    dispatch,
    existing,
    clients,
    registration,
    navigator,
    subscription,
    renewed,
  };
}

it('always displays an incoming push, including with a visible window, as WebKit requires', async () => {
  const f = await worker();
  await f.dispatch('push', {
    data: {
      json: () => ({
        title: 'Review ready',
        dedupeKey: 'session:s1:4',
        url: '/nested/app/tasks/1',
      }),
    },
  });
  expect(f.registration.showNotification).toHaveBeenCalledExactlyOnceWith(
    'Review ready',
    expect.objectContaining({
      tag: 'session:s1:4',
      data: {
        url: 'https://app.example.test/nested/app/tasks/1',
      },
    }),
  );
});

it('resolves the icon and the monochrome badge against the worker scope', async () => {
  const f = await worker(undefined, {
    title: 'Application',
    icon: 'assets/icon.png',
    badge: 'assets/badge.png',
  });
  await f.dispatch('push', {
    data: { json: () => ({ title: 'T', dedupeKey: 'a' }) },
  });
  expect(f.registration.showNotification).toHaveBeenCalledExactlyOnceWith(
    'T',
    expect.objectContaining({
      icon: 'https://app.example.test/nested/app/assets/icon.png',
      badge: 'https://app.example.test/nested/app/assets/badge.png',
    }),
  );
});

it('leaves the icon and badge to the browser when none is configured', async () => {
  const f = await worker();
  await f.dispatch('push', {
    data: { json: () => ({ title: 'T', dedupeKey: 'a' }) },
  });
  const [, shown] = f.registration.showNotification.mock
    .calls[0] as unknown as [string, object];
  expect(shown).not.toHaveProperty('icon');
  expect(shown).not.toHaveProperty('badge');
});

it('focuses and navigates an existing app window and rejects outside-scope click targets', async () => {
  const f = await worker();
  await f.dispatch('notificationclick', {
    notification: {
      close: vi.fn(),
      data: { url: 'https://evil.example/steal' },
    },
  });
  expect(f.existing.navigate).toHaveBeenCalledWith(
    'https://app.example.test/nested/app/',
  );
  expect(f.existing.focus).toHaveBeenCalledOnce();
  expect(f.clients.openWindow).not.toHaveBeenCalled();
  await f.dispatch('notificationclick', {
    notification: {
      close: vi.fn(),
      data: { url: '/nested/app/../outside' },
    },
  });
  expect(f.existing.navigate).toHaveBeenLastCalledWith(
    'https://app.example.test/nested/app/',
  );
});

it('focuses the window before navigating, and hands the target to a window it does not control', async () => {
  const f = await worker();
  const order: string[] = [];
  f.existing.focus.mockImplementation(async () => {
    order.push('focus');
  });
  f.existing.navigate.mockImplementation(async () => {
    order.push('navigate');
    throw new TypeError(
      "This service worker is not the client's active service worker.",
    );
  });
  await f.dispatch('notificationclick', {
    notification: {
      close: vi.fn(),
      data: { url: 'https://app.example.test/nested/app/tasks/1' },
    },
  });
  expect(order).toEqual(['focus', 'navigate']);
  expect(f.existing.postMessage).toHaveBeenCalledExactlyOnceWith({
    kind: 'webPush.navigate',
    url: 'https://app.example.test/nested/app/tasks/1',
  });
  expect(f.clients.openWindow).not.toHaveBeenCalled();
});

it('opens the target when no app window is running', async () => {
  const f = await worker();
  f.clients.matchAll.mockResolvedValue([]);
  await f.dispatch('notificationclick', {
    notification: {
      close: vi.fn(),
      data: { url: '/nested/app/tasks/1' },
    },
  });
  expect(f.clients.openWindow).toHaveBeenCalledExactlyOnceWith(
    'https://app.example.test/nested/app/tasks/1',
  );
});

it('sets the app icon badge to the pushed count and clears it at zero', async () => {
  const f = await worker(memoryIndexedDB());
  const push = (data: object) =>
    f.dispatch('push', { data: { json: () => ({ title: 'T', ...data }) } });
  await push({ dedupeKey: 'a', badge: 4, badgeScope: '', badgeVersion: 1 });
  expect(f.navigator.setAppBadge).toHaveBeenCalledExactlyOnceWith(4);
  await push({ dedupeKey: 'b', badge: 0, badgeScope: '', badgeVersion: 2 });
  expect(f.navigator.clearAppBadge).toHaveBeenCalledOnce();
  await push({ dedupeKey: 'c' });
  expect(f.navigator.setAppBadge).toHaveBeenCalledOnce();
  expect(f.registration.showNotification).toHaveBeenCalledTimes(3);
});

it('keeps the newest badge when a push read earlier arrives later, and still shows that push', async () => {
  const f = await worker(memoryIndexedDB());
  const push = (data: object) =>
    f.dispatch('push', { data: { json: () => ({ title: 'T', ...data }) } });
  await push({ dedupeKey: 'a', badge: 2, badgeScope: '', badgeVersion: 1_000 });
  await push({ dedupeKey: 'b', badge: 0, badgeScope: '', badgeVersion: 3_000 });
  await push({
    dedupeKey: 'late',
    badge: 4,
    badgeScope: '',
    badgeVersion: 2_000,
  });
  expect(f.navigator.setAppBadge).toHaveBeenCalledExactlyOnceWith(2);
  expect(f.navigator.clearAppBadge).toHaveBeenCalledOnce();
  expect(f.registration.showNotification).toHaveBeenCalledTimes(3);
  expect(f.registration.showNotification).toHaveBeenLastCalledWith(
    'T',
    expect.objectContaining({ tag: 'late' }),
  );
  await push({ dedupeKey: 'c', badge: 1, badgeScope: '', badgeVersion: 4_000 });
  expect(f.navigator.setAppBadge).toHaveBeenLastCalledWith(1);
});

it('asks open windows to set the badge again after a push sets it', async () => {
  const f = await worker(memoryIndexedDB());
  await f.dispatch('push', {
    data: {
      json: () => ({
        title: 'T',
        dedupeKey: 'a',
        badge: 3,
        badgeScope: '',
        badgeVersion: 1,
      }),
    },
  });
  expect(f.clients.matchAll).toHaveBeenCalledWith({
    type: 'window',
    includeUncontrolled: true,
  });
  expect(f.existing.postMessage).toHaveBeenCalledExactlyOnceWith({
    kind: 'webPush.badge',
  });
  await f.dispatch('push', {
    data: {
      json: () => ({
        title: 'T',
        dedupeKey: 'b',
        badge: 5,
        badgeScope: '',
        badgeVersion: 0,
      }),
    },
  });
  expect(f.existing.postMessage).toHaveBeenCalledOnce();
});

it('opens the application home for a malformed click URL instead of failing the click', async () => {
  const { dispatch, existing } = await worker();
  await dispatch('notificationclick', {
    notification: { close: vi.fn(), data: { url: 'http://[' } },
  });
  expect(existing.navigate).toHaveBeenCalledWith(
    'https://app.example.test/nested/app/',
  );
});

it('saves a subscription the browser renewed for the person who turned push on, and tells open pages', async () => {
  const storage = memoryIndexedDB();
  const fetch = vi.fn(
    async () =>
      new Response(JSON.stringify({ data: { id: 'renewed-device' } }), {
        status: 200,
      }),
  );
  const { dispatch, registration, existing } = await worker(
    storage,
    { title: 'Application', api: '/nested/app/api' },
    fetch,
  );
  // Without stored device details, a renewal waits until the person turns push on again.
  await dispatch('pushsubscriptionchange', {});
  expect(fetch).not.toHaveBeenCalled();
  await seedDevice(storage);
  await dispatch('pushsubscriptionchange', {});
  const [request] = registration.pushManager.subscribe.mock.calls[0]! as [
    { userVisibleOnly: boolean; applicationServerKey: Uint8Array },
  ];
  expect(request.userVisibleOnly).toBe(true);
  // The stored key is base64url without padding.
  expect([...request.applicationServerKey]).toEqual([1, 0, 1]);
  const [url, init] = fetch.mock.calls[0]! as unknown as [URL, RequestInit];
  expect(url.href).toBe(
    'https://app.example.test/nested/app/api/webPush/subscriptions',
  );
  expect(init).toMatchObject({ method: 'POST', credentials: 'same-origin' });
  expect(JSON.parse(init.body as string)).toEqual({
    name: 'Work laptop',
    locale: 'en-US',
    replaces: 'laptop',
    subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/new' },
  });
  expect(existing.postMessage).toHaveBeenCalledWith({
    kind: 'webPush.device',
    base: '/nested/app/',
    userId: 'alice',
    id: 'renewed-device',
  });
});

it('clears the icon badge and the account’s stored state at sign-out', async () => {
  const storage = memoryIndexedDB();
  const { dispatch, navigator, subscription } = await worker(storage);
  await dispatch('message', { data: { kind: 'webPush.logout' } });
  expect(subscription.unsubscribe).toHaveBeenCalledOnce();
  expect(navigator.clearAppBadge).toHaveBeenCalledOnce();
});

it.each([403, 404])(
  'stops a renewal the server refuses with %s, such as after an account switch, and forgets the device',
  async (status) => {
    const storage = memoryIndexedDB();
    const fetch = vi.fn(async () => new Response('{}', { status }));
    const { dispatch, existing, renewed } = await worker(
      storage,
      { title: 'Application', api: '/nested/app/api' },
      fetch,
    );
    await seedDevice(storage);
    await dispatch('pushsubscriptionchange', {});
    expect(fetch).toHaveBeenCalledOnce();
    expect(renewed.unsubscribe).toHaveBeenCalledOnce();
    expect(existing.postMessage).not.toHaveBeenCalled();
    // With the device forgotten, a later renewal does not try again.
    await dispatch('pushsubscriptionchange', {});
    expect(fetch).toHaveBeenCalledOnce();
  },
);

it('marks a renewal pending until the server confirms it, then remembers the device the server kept', async () => {
  const storage = memoryIndexedDB();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response('{}', { status: 503 }))
    // The server merged the endpoint into another device of the same person and answers with that device's ID.
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { id: 'merged-laptop' } }), {
        status: 200,
      }),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { id: 'merged-laptop' } }), {
        status: 200,
      }),
    );
  const { dispatch } = await worker(
    storage,
    { title: 'Application', api: '/nested/app/api' },
    fetch,
  );
  await seedDevice(storage);
  const stored = () =>
    new Promise<{ pending?: boolean } | undefined>((resolve) => {
      const opening = storage.open('nocobase:push-device:/nested/app/') as {
        result: {
          transaction(name: string): {
            objectStore(): { get(id: string): { result?: unknown } };
            oncomplete?: () => void;
          };
        };
        onsuccess?: () => void;
      };
      opening.onsuccess = () => {
        const tx = opening.result.transaction('device');
        const request = tx.objectStore().get('current');
        tx.oncomplete = () =>
          resolve(request.result as { pending?: boolean } | undefined);
      };
    });
  await dispatch('pushsubscriptionchange', {});
  expect(await stored()).toMatchObject({ deviceId: 'laptop', pending: true });
  await dispatch('pushsubscriptionchange', {});
  expect(await stored()).toMatchObject({
    deviceId: 'merged-laptop',
    pending: false,
  });
  // The next renewal replaces the device the server kept, not the one it removed.
  await dispatch('pushsubscriptionchange', {});
  const [, init] = fetch.mock.calls[2]! as unknown as [URL, RequestInit];
  expect(JSON.parse(init.body as string)).toMatchObject({
    replaces: 'merged-laptop',
  });
});
