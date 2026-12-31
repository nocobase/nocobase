import { createHash } from 'node:crypto';
import { createTestI18nRuntime } from '@nocobase/i18n/testing';
import locales from '../../server/locales/index.js';
import type { WebPushServerResource } from '../../server/locales/en-US.js';
import { expect, it, vi } from 'vitest';
import {
  appPath,
  createWebPushService,
  pushTarget,
  type PreparedPush,
} from '../../server/service.js';
import {
  createSubscriptions,
  memoryExclusive,
  PushTransportError,
} from '../../server/subscriptions.js';

const input: PreparedPush = {
  device: { id: 'device', userId: 'alice' },
  message: {
    title: 'Review',
    body: 'Please review',
    url: '/main/tasks',
    dedupeKey: 'task:1',
    beforeSend: { name: 'policy', context: { task: '1' } },
  },
};
function fixture() {
  const row = { id: 'device', userId: 'alice', enabled: true };
  const remove = vi.fn();
  const transport = vi.fn(async () => 201);
  const service = createWebPushService({
    subscriptions: {
      get: async (owner) => (owner === 'alice' ? row : null),
      open: () => ({}),
      expire: remove,
    } as never,
    notifications: () => null as never,
    transport,
    base: '/main',
  });
  return { row, remove, transport, service };
}
it('fails closed without a hook and rechecks current business permission and device state on every attempt', async () => {
  const f = fixture();
  const signal = new AbortController().signal;
  expect(await f.service.deliver(input, signal)).toMatchObject({
    status: 'failed',
    disposition: 'never',
  });
  const hook = vi.fn(async () => false as const);
  f.service.beforeSend('policy', hook);
  expect(await f.service.deliver(input, signal)).toEqual({
    status: 'accepted',
  });
  expect(hook).toHaveBeenCalledOnce();
  f.row.enabled = false;
  expect(await f.service.deliver(input, signal)).toEqual({
    status: 'accepted',
  });
  expect(
    await f.service.deliver(
      {
        ...input,
        device: { ...input.device, userId: 'removed' },
      },
      signal,
    ),
  ).toEqual({ status: 'accepted' });
  expect(hook).toHaveBeenCalledOnce();
  expect(f.transport).not.toHaveBeenCalled();
});
it.each([404, 410])(
  'sends generic fields without queue context and cleans up HTTP %s subscriptions',
  async (status) => {
    const f = fixture();
    f.service.beforeSend('policy', async () => ({ title: 'Localized title' }));
    f.transport.mockResolvedValue(status);
    expect(
      await f.service.deliver(input, new AbortController().signal),
    ).toMatchObject({ status: 'failed', disposition: 'never' });
    expect(f.transport).toHaveBeenCalledWith(
      {},
      {
        title: 'Localized title',
        body: 'Please review',
        url: '/main/tasks',
        dedupeKey: 'task:1',
      },
      expect.any(AbortSignal),
      { ttl: undefined, urgency: undefined },
    );
    expect(f.remove).toHaveBeenCalledWith(f.row);
  },
);
it('rejects external, traversal and sibling-base click destinations', () => {
  for (const url of [
    'https://evil.test/main/a',
    '//evil.test/main/a',
    '/main/../outside',
    '/main-other/',
  ])
    expect(() => pushTarget(url, '/main')).toThrow();
  expect(pushTarget('/main/tasks?a=1#details', '/main')).toBe(
    '/main/tasks?a=1#details',
  );
});

it.each([...Object.keys(locales), 'de-DE-u-co-phonebk'])(
  'uses the device language for a test notification in %s',
  async (locale) => {
    const sendDirect = vi.fn(async () => ({
      results: [{ status: 'accepted' }],
    }));
    const i18n = await createTestI18nRuntime({
      namespaces: { '@nocobase/app-plugin-notification-web-push': locales },
    });
    const expectedLocale = locale.startsWith('de') ? 'de-DE' : locale;
    const { default: copy } = (await locales[expectedLocale]()) as {
      default: WebPushServerResource;
    };
    const service = createWebPushService({
      subscriptions: { get: async () => ({ enabled: true, locale }) } as never,
      i18n,
      notifications: () => ({ sendDirect }) as never,
      transport: async () => 201,
      base: '/',
    });
    await service.test('alice', 'device');
    expect(sendDirect).toHaveBeenCalledWith({
      to: { channel: 'webPush' },
      message: expect.objectContaining({ title: copy.testNotification }),
    });
  },
);
it('rejects hook-produced oversized payloads without transport or retries', async () => {
  const f = fixture();
  f.service.beforeSend('policy', async () => ({ body: '中'.repeat(1400) }));
  expect(
    await f.service.deliver(input, new AbortController().signal),
  ).toMatchObject({ status: 'failed', disposition: 'never' });
  expect(f.transport).not.toHaveBeenCalled();
});

it.each([
  [new PushTransportError('Web Push transport failed.', false), 'failed'],
  [
    new PushTransportError('Web Push transport failed.', true),
    'submission_unknown',
  ],
])(
  'retries a push that never reached the push service and leaves a possibly sent one unknown',
  async (error, status) => {
    const f = fixture();
    f.service.beforeSend('policy', async () => ({}));
    f.transport.mockRejectedValue(error);
    expect(
      await f.service.deliver(input, new AbortController().signal),
    ).toMatchObject(
      status === 'failed'
        ? {
            status,
            disposition: 'same_provider',
            error: { category: 'network' },
          }
        : { status },
    );
  },
);
it.each([
  [401, 'PUSH_AUTH_REJECTED', 'authentication', 'never'],
  [410, 'PUSH_SUBSCRIPTION_EXPIRED', 'recipient', 'never'],
  [413, 'PUSH_PAYLOAD_INVALID', 'provider', 'never'],
  [429, 'PUSH_RATE_LIMITED', 'rate_limit', 'same_provider'],
  [400, 'PUSH_REJECTED', 'provider', 'never'],
  [503, 'PUSH_SERVICE_UNAVAILABLE', 'provider', 'same_provider'],
])(
  'files HTTP %s of the push service as %s',
  async (status, code, category, disposition) => {
    const f = fixture();
    f.service.beforeSend('policy', async () => ({}));
    f.transport.mockResolvedValue(status);
    expect(
      await f.service.deliver(input, new AbortController().signal),
    ).toMatchObject({ disposition, error: { code, category } });
  },
);
it('reports an expired subscription even when removing it fails', async () => {
  const f = fixture();
  f.service.beforeSend('policy', async () => ({}));
  f.transport.mockResolvedValue(410);
  f.remove.mockRejectedValue(new Error('database unavailable'));
  expect(
    await f.service.deliver(input, new AbortController().signal),
  ).toMatchObject({
    status: 'failed',
    disposition: 'never',
    error: { category: 'recipient' },
  });
});
it('joins application paths onto any base path without doubled slashes', () => {
  expect(appPath('/main', '/approvals/1')).toBe('/main/approvals/1');
  expect(appPath('/main//', '/')).toBe('/main/');
  expect(appPath('/', '/inbox')).toBe('/inbox');
  expect(appPath('/')).toBe('/');
});
it('tests through the configured channel and keeps the cooldown only when the test was accepted', async () => {
  const sendDirect = vi
    .fn()
    .mockResolvedValueOnce({
      results: [{ status: 'failed', error: { category: 'network' } }],
    })
    .mockResolvedValue({ results: [{ status: 'accepted' }] });
  const service = createWebPushService({
    subscriptions: {
      get: async () => ({ enabled: true, locale: 'en-US' }),
    } as never,
    notifications: () => ({ sendDirect }) as never,
    transport: async () => 201,
    base: '/main/',
    channel: () => 'browserPush',
  });
  await expect(service.test('alice', 'device')).rejects.toMatchObject({
    code: 'network',
  });
  await service.test('alice', 'device');
  await expect(service.test('alice', 'device')).rejects.toMatchObject({
    code: 'limited',
  });
  expect(sendDirect).toHaveBeenCalledTimes(2);
  expect(sendDirect).toHaveBeenLastCalledWith({
    to: { channel: 'browserPush' },
    message: expect.objectContaining({ url: '/main/' }),
  });
});

it('lets one of two new browsers take the last device place', async () => {
  const rows: { id: string; userId: string; endpointHash: string }[] = [
    { id: 'one', userId: 'alice', endpointHash: 'one' },
  ];
  // Every read yields, so without the lock both saves would count before either inserts.
  const tick = () => new Promise((resolve) => setTimeout(resolve, 1));
  const repository = {
    findOne: async ({ filter }: { filter: { endpointHash: string } }) => {
      await tick();
      return rows.find((row) => row.endpointHash === filter.endpointHash);
    },
    count: async ({ filter }: { filter: { userId: string } }) => {
      await tick();
      return rows.filter((row) => row.userId === filter.userId).length;
    },
    createOne: async ({ values }: { values: (typeof rows)[number] }) => {
      await tick();
      rows.push(values);
    },
  };
  const subscriptions = createSubscriptions(
    () => ({ repository: () => repository }) as never,
    { ready: true, seal: () => 'sealed', open: () => '{}' },
    () => 2,
    memoryExclusive(),
  );
  const input = (endpoint: string) => ({
    name: 'Browser',
    locale: 'en-US',
    subscription: {
      endpoint: `https://fcm.googleapis.com/fcm/send/${endpoint}`,
      keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) },
    },
  });
  const results = await Promise.allSettled([
    subscriptions.save('alice', input('a')),
    subscriptions.save('alice', input('b')),
  ]);
  expect(rows).toHaveLength(2);
  expect(results.map((result) => result.status).toSorted()).toEqual([
    'fulfilled',
    'rejected',
  ]);
  expect(
    results.find((result) => result.status === 'rejected')?.reason,
  ).toMatchObject({ code: 'device_limit_reached' });
});

it.each([
  ['renewed in place', { replaces: 'device' }, 'new'],
  ['saved again', {}, 'old'],
])(
  'answers a device removed while it was %s as missing, not as saved',
  async (_case, extra, endpoint) => {
    const stored = {
      id: 'device',
      userId: 'alice',
      enabled: true,
      endpointHash: createHash('sha256')
        .update('https://fcm.googleapis.com/fcm/send/old')
        .digest('hex'),
    };
    const repository = {
      findOne: async ({
        filter,
      }: {
        filter: { id?: string; endpointHash?: string };
      }) =>
        filter.id === stored.id || filter.endpointHash === stored.endpointHash
          ? stored
          : undefined,
      // Another request removed the device between the read and this update.
      updateMany: async () => ({ updatedCount: 0 }),
    };
    const subscriptions = createSubscriptions(
      () => ({ repository: () => repository }) as never,
      { ready: true, seal: () => 'sealed', open: () => '{}' },
    );
    await expect(
      subscriptions.save('alice', {
        name: 'Browser',
        locale: 'en-US',
        ...extra,
        subscription: {
          endpoint: `https://fcm.googleapis.com/fcm/send/${endpoint}`,
          keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) },
        },
      }),
    ).rejects.toMatchObject({ code: 'missing' });
  },
);
