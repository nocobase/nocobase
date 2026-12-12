import { ApiClientError } from '@nocobase/app-client';
import { afterEach, expect, it, vi } from 'vitest';
import {
  decodeKey,
  subscribeDevice,
  verifyDevice,
  deviceKey,
  pushBase,
  registerWorker,
  currentDevice,
  defaultDeviceName,
  rememberDevice,
  unsubscribeDevice,
  storedDevice,
} from '../../client/browser.js';
import { memoryIndexedDB } from '../fixtures/memory-indexeddb.js';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('uses one trailing-slash scope for router roots, device identity and worker registration', async () => {
  const register = vi.fn(async () => ({}));
  vi.stubGlobal('navigator', {
    serviceWorker: { register, addEventListener: vi.fn() },
  });
  expect(pushBase('/')).toBe('/');
  expect(pushBase('/nested/app')).toBe('/nested/app/');
  expect(deviceKey('/nested/app', 'alice')).toBe(
    deviceKey('/nested/app/', 'alice'),
  );
  await registerWorker('/nested/app');
  expect(register).toHaveBeenCalledExactlyOnceWith(
    '/nested/app/push-worker.js',
    { scope: '/nested/app/', updateViaCache: 'none' },
  );
});

it('uses the default device identity and logout protocol', async () => {
  const base = '/nested/app/';
  expect(currentDevice(base, 'alice')).toBeNull();
  rememberDevice(base, 'alice', 'persisted-server-device');
  const unsubscribe = vi.fn(async () => true);
  const postMessage = vi.fn();
  const close = vi.fn();
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: async () => ({
        pushManager: { getSubscription: async () => ({ unsubscribe }) },
        active: { postMessage },
        getNotifications: async () => [{ close }],
      }),
    },
  });
  const request = vi.fn(async () => ({})) as never;
  await unsubscribeDevice({ request }, base, 'alice');
  expect(request).toHaveBeenCalledExactlyOnceWith({
    method: 'DELETE',
    path: 'webPush/subscriptions/persisted-server-device',
    signal: expect.any(AbortSignal),
  });
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(postMessage).toHaveBeenCalledWith({ kind: 'webPush.logout' });
  expect(close).toHaveBeenCalledOnce();
  expect(currentDevice(base, 'alice')).toBeNull();
});

it('opens a clicked notification target the worker could not navigate to, on this origin only', async () => {
  const listeners: ((event: { data: unknown }) => void)[] = [];
  const container = {
    register: vi.fn(async () => ({})),
    addEventListener: (
      _: string,
      listener: (event: { data: unknown }) => void,
    ) => listeners.push(listener),
  };
  vi.stubGlobal('navigator', { serviceWorker: container });
  const assign = vi.fn();
  vi.stubGlobal('location', {
    href: 'https://app.example.test/app/',
    origin: 'https://app.example.test',
    assign,
  });
  await registerWorker('/app');
  await registerWorker('/app');
  expect(listeners).toHaveLength(1);
  listeners[0]!({
    data: { kind: 'webPush.navigate', url: 'https://evil.example/x' },
  });
  listeners[0]!({ data: { kind: 'other', url: '/app/tasks/1' } });
  expect(assign).not.toHaveBeenCalled();
  listeners[0]!({ data: { kind: 'webPush.navigate', url: '/app/tasks/1' } });
  expect(assign).toHaveBeenCalledExactlyOnceWith(
    'https://app.example.test/app/tasks/1',
  );
});

it('names a device after its browser and system from the user agent', () => {
  expect(
    defaultDeviceName(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      0,
    ),
  ).toBe('Chrome · macOS');
  expect(
    defaultDeviceName(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
      0,
    ),
  ).toBe('Edge · Windows');
  expect(
    defaultDeviceName(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
      5,
    ),
  ).toBe('Safari · iPhone');
  expect(
    defaultDeviceName(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
      5,
    ),
  ).toBe('Safari · iPad');
  expect(defaultDeviceName('', 0)).toBe('Browser');
});

it('decodes unpadded base64url VAPID keys', () => {
  expect([...decodeKey('AQAB')]).toEqual([1, 0, 1]);
  expect([...decodeKey('-_8')]).toEqual([251, 255]);
});

function browserPush(key: number[]) {
  const existing = {
    options: { applicationServerKey: new Uint8Array(key).buffer },
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/old' }),
  };
  const fresh = {
    options: { applicationServerKey: new Uint8Array([1, 0, 1]).buffer },
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/new' }),
  };
  const pushManager = {
    getSubscription: vi.fn(async () => existing),
    subscribe: vi.fn(async () => {
      pushManager.getSubscription.mockResolvedValue(fresh);
      return fresh;
    }),
  };
  return {
    existing,
    pushManager,
    registration: { pushManager } as unknown as ServiceWorkerRegistration,
  };
}
const input = {
  base: '/app/',
  userId: 'alice',
  publicKey: 'AQAB',
  name: 'Laptop',
  locale: 'en-US',
};
const endpoints = (request: ReturnType<typeof vi.fn>) =>
  request.mock.calls.map(
    ([call]) =>
      (call as { json: { subscription: { endpoint: string } } }).json
        .subscription.endpoint,
  );

it('keeps a subscription made for the current key and replaces one made for a rotated key', async () => {
  const current = browserPush([1, 0, 1]);
  const request = vi.fn(async () => ({ data: { id: 'device' } }));
  await subscribeDevice({ request } as never, current.registration, input);
  expect(current.pushManager.subscribe).not.toHaveBeenCalled();
  expect(currentDevice('/app/', 'alice')).toBe('device');

  const rotated = browserPush([9, 9, 9]);
  request.mockClear();
  await subscribeDevice({ request } as never, rotated.registration, input);
  expect(rotated.existing.unsubscribe).toHaveBeenCalledOnce();
  expect(endpoints(request)).toEqual([
    'https://fcm.googleapis.com/fcm/send/new',
  ]);
});

it('subscribes a browser afresh when its subscription belongs to the previous account', async () => {
  const shared = browserPush([1, 0, 1]);
  const request = vi
    .fn()
    .mockRejectedValueOnce(
      new ApiClientError('Owned.', {
        status: 403,
        reason: 'PUSH_OWNED',
        method: 'POST',
        url: '/api/webPush/subscriptions',
      }),
    )
    .mockResolvedValue({ data: { id: 'bob-device' } });
  await subscribeDevice({ request } as never, shared.registration, {
    ...input,
    userId: 'bob',
  });
  expect(shared.existing.unsubscribe).toHaveBeenCalledOnce();
  expect(endpoints(request)).toEqual([
    'https://fcm.googleapis.com/fcm/send/old',
    'https://fcm.googleapis.com/fcm/send/new',
  ]);
  expect(currentDevice('/app/', 'bob')).toBe('bob-device');
});

it.each([
  [404, false],
  [410, false],
  [500, true],
])(
  'always unsubscribes the browser at sign-out when the server answers %s',
  async (status, rethrown) => {
    rememberDevice('/app/', 'alice', 'device/1');
    const unsubscribe = vi.fn(async () => true);
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: async () => ({
          pushManager: { getSubscription: async () => ({ unsubscribe }) },
          getNotifications: async () => [],
        }),
      },
    });
    const request = vi.fn(async () => {
      throw new ApiClientError('Failed.', {
        status,
        method: 'DELETE',
        url: '/api/webPush/subscriptions/device%2F1',
      });
    });
    const done = unsubscribeDevice({ request } as never, '/app/', 'alice');
    if (rethrown) await expect(done).rejects.toMatchObject({ status });
    else await done;
    expect(request).toHaveBeenCalledWith({
      method: 'DELETE',
      path: 'webPush/subscriptions/device%2F1',
      signal: expect.any(AbortSignal),
    });
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(currentDevice('/app/', 'alice')).toBeNull();
  },
);

it('signs out even when the server never answers and a cleanup step throws', async () => {
  rememberDevice('/app/', 'alice', 'device');
  const close = vi.fn();
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: async () => ({
        pushManager: {
          getSubscription: async () => ({
            unsubscribe: async () => {
              throw new Error('Unsubscribing failed.');
            },
          }),
        },
        getNotifications: async () => [{ close }],
      }),
    },
  });
  // A request that only ends when its signal aborts, like a server that never answers.
  const request = vi.fn(
    ({ signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason)),
      ),
  );
  await expect(
    unsubscribeDevice({ request } as never, '/app/', 'alice', { timeout: 20 }),
  ).rejects.toThrow();
  // The browser cleanup after the failed unsubscribe still ran.
  expect(close).toHaveBeenCalledOnce();
  expect(currentDevice('/app/', 'alice')).toBeNull();
});

it('renews a registered device in place when the server key changed, and leaves a current one alone', async () => {
  vi.stubGlobal('Notification', { permission: 'granted' });
  const rotated = browserPush([9, 9, 9]);
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: async () => rotated.registration },
  });
  const request = vi.fn(async () => ({ data: { id: 'device' } }));
  const device = { ...input, deviceId: 'device' };
  expect(await verifyDevice({ request } as never, device)).toBe(true);
  expect(rotated.existing.unsubscribe).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      json: expect.objectContaining({
        replaces: 'device',
        subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/new' },
      }),
    }),
  );

  const current = browserPush([1, 0, 1]);
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: async () => current.registration },
  });
  request.mockClear();
  expect(await verifyDevice({ request } as never, device)).toBe(false);
  expect(request).not.toHaveBeenCalled();
});

it('turns push on as a new device when the remembered one was removed meanwhile', async () => {
  const push = browserPush([1, 0, 1]);
  const request = vi
    .fn()
    .mockRejectedValueOnce(
      new ApiClientError('Missing.', {
        status: 404,
        reason: 'PUSH_MISSING',
        method: 'POST',
        url: '/api/webPush/subscriptions',
      }),
    )
    .mockResolvedValue({ data: { id: 'fresh' } });
  await subscribeDevice({ request } as never, push.registration, {
    ...input,
    replaces: 'removed',
  });
  expect(
    request.mock.calls.map(
      ([call]) => (call as { json: { replaces?: string } }).json.replaces,
    ),
  ).toEqual(['removed', undefined]);
  expect(currentDevice('/app/', 'alice')).toBe('fresh');
});

const refused = (status: number, reason: string) =>
  new ApiClientError('Refused.', {
    status,
    reason,
    method: 'POST',
    url: '/api/webPush/subscriptions',
  });

it.each([
  ['another tab switched to another account', 404, 'PUSH_MISSING'],
  ['the device was removed on another device', 404, 'PUSH_MISSING'],
  ["the endpoint is another account's", 403, 'PUSH_OWNED'],
])(
  'stops an automatic renewal without adding a device when %s',
  async (_case, status, why) => {
    vi.stubGlobal('Notification', { permission: 'granted' });
    vi.stubGlobal('indexedDB', memoryIndexedDB());
    const rotated = browserPush([9, 9, 9]);
    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistration: async () => rotated.registration },
    });
    rememberDevice('/app/', 'alice', 'device');
    const request = vi.fn().mockRejectedValue(refused(status, why));
    expect(
      await verifyDevice({ request } as never, {
        ...input,
        deviceId: 'device',
      }),
    ).toBe(true);
    // One save, for the remembered device only: never retried without `replaces` as a new device.
    expect(request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        json: expect.objectContaining({ replaces: 'device' }),
      }),
    );
    expect(currentDevice('/app/', 'alice')).toBeNull();
    expect(await storedDevice('/app/')).toBeUndefined();
    const fresh = await rotated.pushManager.getSubscription();
    expect(fresh.unsubscribe).toHaveBeenCalledOnce();
  },
);

it('sends a renewal whose first save failed offline again when the settings open, though the key now matches', async () => {
  vi.stubGlobal('Notification', { permission: 'granted' });
  vi.stubGlobal('indexedDB', memoryIndexedDB());
  const rotated = browserPush([9, 9, 9]);
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: async () => rotated.registration },
  });
  const device = { ...input, deviceId: 'device' };
  const request = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValue({ data: { id: 'device' } });
  await expect(verifyDevice({ request } as never, device)).rejects.toThrow(
    'Failed to fetch',
  );
  expect(await storedDevice('/app/')).toMatchObject({
    deviceId: 'device',
    pending: true,
  });
  // The browser now holds a subscription for the current key, which the server never received.
  expect(await verifyDevice({ request } as never, device)).toBe(true);
  expect(rotated.pushManager.subscribe).toHaveBeenCalledOnce();
  expect(request).toHaveBeenLastCalledWith(
    expect.objectContaining({
      json: expect.objectContaining({
        replaces: 'device',
        subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/new' },
      }),
    }),
  );
  expect((await storedDevice('/app/'))?.pending).toBeUndefined();
  request.mockClear();
  expect(await verifyDevice({ request } as never, device)).toBe(false);
  expect(request).not.toHaveBeenCalled();
});

it("checks with the server when another account turned push on in this browser, and leaves that account's details until it answers", async () => {
  vi.stubGlobal('Notification', { permission: 'granted' });
  vi.stubGlobal('indexedDB', memoryIndexedDB());
  // Bob turned push on here without Alice signing out: the subscription, for the current key, is his.
  const shared = browserPush([1, 0, 1]);
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: async () => shared.registration },
  });
  const { publicKey, base, name, locale } = input;
  await subscribeDevice(
    { request: async () => ({ data: { id: 'bob-device' } }) } as never,
    shared.registration,
    { base, publicKey, name, locale, userId: 'bob' },
  );
  rememberDevice('/app/', 'alice', 'alice-device');
  let seen: unknown;
  const request = vi.fn(async () => {
    seen = await storedDevice('/app/');
    throw refused(403, 'PUSH_OWNED');
  });
  // Alice opens the settings again.
  expect(
    await verifyDevice({ request } as never, {
      ...input,
      deviceId: 'alice-device',
    }),
  ).toBe(true);
  expect(seen).toMatchObject({ userId: 'bob', deviceId: 'bob-device' });
  expect(seen).not.toHaveProperty('pending');
  expect(request).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      json: expect.objectContaining({
        replaces: 'alice-device',
        subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/old' },
      }),
    }),
  );
  // This browser no longer receives Bob's pushes, and Alice's page shows it as not on.
  expect(shared.existing.unsubscribe).toHaveBeenCalledOnce();
  expect(currentDevice('/app/', 'alice')).toBeNull();
  expect(await storedDevice('/app/')).toBeUndefined();
});

it('turns push on again after the device was removed elsewhere and another account took the subscription', async () => {
  vi.stubGlobal('indexedDB', memoryIndexedDB());
  const shared = browserPush([1, 0, 1]);
  const request = vi
    .fn()
    .mockRejectedValueOnce(refused(404, 'PUSH_MISSING'))
    .mockRejectedValueOnce(refused(403, 'PUSH_OWNED'))
    .mockResolvedValue({ data: { id: 'fresh' } });
  await subscribeDevice({ request } as never, shared.registration, {
    ...input,
    replaces: 'removed',
  });
  expect(
    request.mock.calls.map(
      ([call]) => (call as { json: { replaces?: string } }).json.replaces,
    ),
  ).toEqual(['removed', undefined, undefined]);
  expect(endpoints(request)).toEqual([
    'https://fcm.googleapis.com/fcm/send/old',
    'https://fcm.googleapis.com/fcm/send/old',
    'https://fcm.googleapis.com/fcm/send/new',
  ]);
  expect(currentDevice('/app/', 'alice')).toBe('fresh');
  expect(await storedDevice('/app/')).toMatchObject({ deviceId: 'fresh' });
  expect((await storedDevice('/app/'))?.pending).toBeUndefined();
});

it("keeps replacing the person's own device when another account owns the browser's subscription", async () => {
  const shared = browserPush([1, 0, 1]);
  const request = vi
    .fn()
    .mockRejectedValueOnce(refused(403, 'PUSH_OWNED'))
    .mockResolvedValue({ data: { id: 'device' } });
  await subscribeDevice({ request } as never, shared.registration, {
    ...input,
    replaces: 'device',
  });
  // Both saves replace the device, so the server never counts the browser as a new one.
  expect(
    request.mock.calls.map(
      ([call]) => (call as { json: { replaces?: string } }).json.replaces,
    ),
  ).toEqual(['device', 'device']);
  expect(currentDevice('/app/', 'alice')).toBe('device');
});

it('leaves nothing to send again when the replaced device was removed and the new save fails', async () => {
  vi.stubGlobal('indexedDB', memoryIndexedDB());
  const push = browserPush([1, 0, 1]);
  const request = vi
    .fn()
    .mockRejectedValueOnce(refused(404, 'PUSH_MISSING'))
    .mockRejectedValueOnce(new TypeError('Failed to fetch'));
  rememberDevice('/app/', 'alice', 'removed');
  await expect(
    subscribeDevice({ request } as never, push.registration, {
      ...input,
      replaces: 'removed',
    }),
  ).rejects.toThrow('Failed to fetch');
  expect(await storedDevice('/app/')).toBeUndefined();
  expect(currentDevice('/app/', 'alice')).toBeNull();
});
