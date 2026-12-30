import { createECDH, randomBytes } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { expect, vi } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneServer } from '../fixtures/app/server/standalone.js';
import { webPushServiceToken } from '../../server/tokens.js';
import { appPath, type AfterSubscribe } from '../../server/service.js';
import { notificationServiceToken as coreService } from '@nocobase/notification';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import { Hono } from 'hono';
import deviceRoutes from '../../server/routes/index.js';
import {
  findUndeclaredApiRoutes,
  findApiDocumentSchemaProblems,
  generateApiDocument,
} from '@nocobase/app-server/router';

const transport = vi.hoisted(() => ({
  requests: [] as string[],
  /** The VAPID `Authorization` header of each request, by endpoint. */
  authorization: new Map<string, string>(),
  outcome: new Map<string, number | Error>(),
}));
vi.mock('node:https', () => ({
  Agent: class {
    destroy() {}
  },
  request: (
    url: URL,
    options: { readonly headers?: Record<string, string> },
    callback: (response: object) => void,
  ) => {
    const req = new EventEmitter() as EventEmitter & { end: () => void };
    req.end = () => {
      transport.requests.push(url.href);
      const authorization = options.headers?.Authorization;
      if (authorization) transport.authorization.set(url.href, authorization);
      const outcome = transport.outcome.get(url.href) ?? 201;
      if (outcome instanceof Error) req.emit('error', outcome);
      else
        callback({
          statusCode: outcome,
          on() {
            return this;
          },
          resume() {},
        });
    };
    return req;
  },
}));
const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    config: { store: { type: 'memory' } },
    push: {
      privateKey: 'b'.repeat(64),
      contact: 'mailto:test@example.com',
      maxDevices: 3,
    },
  },
});

async function account(testApp: Parameters<typeof signIn>[0], name: string) {
  const credentials = {
    email: `${name}@example.com`,
    password: 'web-push-test-password',
  };
  expect(
    (
      await testApp.request('/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify({ ...credentials, name }),
      })
    ).status,
  ).toBe(200);
  return signIn(testApp, credentials);
}
function subscription(endpoint: string) {
  const pair = createECDH('prime256v1');
  pair.generateKeys();
  return {
    name: 'Browser',
    locale: 'de-DE-u-co-phonebk',
    subscription: {
      endpoint: `https://fcm.googleapis.com/fcm/send/${endpoint}`,
      keys: {
        p256dh: pair.getPublicKey().toString('base64url'),
        auth: randomBytes(16).toString('base64url'),
      },
    },
  };
}

test('rejects unknown JSON fields and returns current device state with strict HTTP statuses', async ({
  testApp,
}) => {
  const browser = await account(testApp, 'contracts');
  const input = subscription('contracts');
  const send = (method: string, path: string, body?: object) =>
    browser.fetch(`/webPush${path}`, {
      method,
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  for (const body of [
    { ...input, unexpected: true },
    { ...input, subscription: { ...input.subscription, unexpected: true } },
    {
      ...input,
      subscription: {
        ...input.subscription,
        keys: { ...input.subscription.keys, unexpected: true },
      },
    },
  ])
    expect((await send('POST', '/subscriptions', body)).status).toBe(400);
  // Browser PushSubscription.toJSON() includes a nullable expiration timestamp.
  const native = { ...input.subscription, expirationTime: null };
  const saved = await send('POST', '/subscriptions', {
    ...input,
    subscription: native,
  });
  expect(saved.status).toBe(200);
  const device = (await saved.json()).data;
  expect(device).toMatchObject({ locale: 'de-DE-u-co-phonebk', enabled: true });
  expect(device).not.toHaveProperty('subscription');
  const renewed = await send('POST', '/subscriptions', {
    ...input,
    subscription: { ...native, expirationTime: 1_800_000_000_000 },
  });
  expect(renewed.status).toBe(200);
  expect((await renewed.json()).data.id).toBe(device.id);
  const unsupported = await send('POST', '/subscriptions', {
    ...input,
    subscription: {
      ...native,
      endpoint: 'https://unsupported.example.test/push',
    },
  });
  expect(unsupported.status).toBe(400);
  expect(await unsupported.json()).toMatchObject({
    error: { reason: 'PUSH_ENDPOINT' },
  });
  expect(
    (
      await send('PATCH', `/subscriptions/${device.id}`, {
        enabled: false,
        unexpected: true,
      })
    ).status,
  ).toBe(400);
  const patched = await send('PATCH', `/subscriptions/${device.id}`, {
    enabled: false,
  });
  expect(patched.status).toBe(200);
  expect((await patched.json()).data).toMatchObject({
    ...device,
    enabled: false,
    updatedAt: expect.any(String),
  });
  const repeated = await send('POST', '/subscriptions', input);
  expect((await repeated.json()).data).toMatchObject({
    id: device.id,
    enabled: false,
  });
  expect((await send('POST', `/subscriptions/${device.id}/test`)).status).toBe(
    503,
  );
  const deleted = await send('DELETE', `/subscriptions/${device.id}`);
  expect(deleted.status).toBe(204);
  expect(await deleted.text()).toBe('');
  expect((await send('DELETE', `/subscriptions/${device.id}`)).status).toBe(
    404,
  );
  expect(
    (await send('PATCH', `/subscriptions/${device.id}`, { enabled: true }))
      .status,
  ).toBe(404);
});

test('limits each person to the configured number of browsers and saves one endpoint once under concurrency', async ({
  testApp,
}) => {
  const browser = await account(testApp, 'limits');
  const post = (body: object) =>
    browser.fetch('/webPush/subscriptions', {
      method: 'POST',
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const same = subscription('limits-concurrent');
  const saved = await Promise.all([post(same), post(same)]);
  expect(saved.map((response) => response.status)).toEqual([200, 200]);
  const [first, second] = await Promise.all(
    saved.map(async (response) => (await response.json()).data.id),
  );
  expect(second).toBe(first);
  for (const name of ['limits-second', 'limits-third'])
    expect((await post(subscription(name))).status).toBe(200);
  const refused = await post(subscription('limits-fourth'));
  expect(refused.status).toBe(409);
  expect(await refused.json()).toMatchObject({
    error: { reason: 'PUSH_DEVICE_LIMIT_REACHED' },
  });
  // A browser already subscribed renews its subscription at the limit.
  expect((await post(same)).status).toBe(200);
  const listed = await browser.fetch('/webPush/subscriptions');
  expect(listed.headers.get('cache-control')).toBe('no-store');
  const { data } = (await listed.json()) as {
    data: { id: string; createdAt: string }[];
  };
  expect(data).toHaveLength(3);
  expect(data[0]!.id).toBe(first);
  expect(data.map((device) => device.createdAt)).toEqual(
    data.map((device) => device.createdAt).toSorted(),
  );
});

test('renews a device in place for its own person only, keeping its ID, name and paused state', async ({
  testApp,
}) => {
  const alice = await account(testApp, 'renew-alice');
  const bob = await account(testApp, 'renew-bob');
  const send = (
    who: typeof alice,
    method: string,
    path: string,
    body?: object,
  ) =>
    who.fetch(`/webPush${path}`, {
      method,
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const device = (
    await (
      await send(alice, 'POST', '/subscriptions', subscription('renew-old'))
    ).json()
  ).data;
  for (const name of ['renew-2', 'renew-3'])
    await send(alice, 'POST', '/subscriptions', subscription(name));
  await send(alice, 'PATCH', `/subscriptions/${device.id}`, { enabled: false });
  // Another account signed in on the same browser cannot take Alice's device.
  const foreign = await send(bob, 'POST', '/subscriptions', {
    ...subscription('renew-new'),
    replaces: device.id,
  });
  expect(foreign.status).toBe(404);
  expect(await foreign.json()).toMatchObject({
    error: { reason: 'PUSH_MISSING' },
  });
  expect(
    (await (await send(bob, 'GET', '/subscriptions')).json()).meta.total,
  ).toBe(0);
  // Alice, at her device limit, renews the paused device in place.
  const renewed = await send(alice, 'POST', '/subscriptions', {
    ...subscription('renew-new'),
    name: 'Other name',
    replaces: device.id,
  });
  expect(renewed.status).toBe(200);
  expect((await renewed.json()).data).toMatchObject({
    id: device.id,
    name: device.name,
    enabled: false,
  });
  const listed = (await (await send(alice, 'GET', '/subscriptions')).json())
    .data as { id: string }[];
  expect(listed).toHaveLength(3);
  expect(listed[0]!.id).toBe(device.id);
  // A removed device cannot be renewed.
  await send(alice, 'DELETE', `/subscriptions/${device.id}`);
  expect(
    (
      await send(alice, 'POST', '/subscriptions', {
        ...subscription('renew-newer'),
        replaces: device.id,
      })
    ).status,
  ).toBe(404);
});

test('keeps a device renewed in place when its old endpoint reports gone afterwards', async ({
  app,
  testApp,
}) => {
  const alice = await account(testApp, 'late-gone');
  const service = app.container.resolve(webPushServiceToken);
  const save = (body: object) =>
    alice.fetch('/webPush/subscriptions', {
      method: 'POST',
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const old = subscription('late-old');
  const device = (await (await save(old)).json()).data;
  const userId = (await service.subscriptions.enabled()).find(
    (row) => row.id === device.id,
  )!.userId;
  transport.outcome.set(old.subscription.endpoint, 410);
  // The browser renews the device while a push to its old endpoint is still on its way.
  service.beforeSend('late-renewal', async () => {
    expect(
      (await save({ ...subscription('late-new'), replaces: device.id })).status,
    ).toBe(200);
    return {};
  });
  expect(
    await service.deliver(
      {
        device: { id: device.id, userId },
        message: {
          title: 'Late',
          body: '',
          url: appPath(app.config.get<string>('app.publicBasePath') ?? '/'),
          dedupeKey: 'late',
          beforeSend: { name: 'late-renewal' },
        },
      },
      new AbortController().signal,
    ),
  ).toMatchObject({ status: 'failed', error: { category: 'recipient' } });
  expect(transport.requests).toContain(old.subscription.endpoint);
  expect(await service.subscriptions.get(userId, device.id)).not.toBeNull();
});

test('signs with a saved VAPID key and contact at once, and renews a device subscribed with the old key', async ({
  app,
  testApp,
}) => {
  const alice = await account(testApp, 'key-change');
  const service = app.container.resolve(webPushServiceToken);
  const save = (body: object) =>
    alice.fetch('/webPush/subscriptions', {
      method: 'POST',
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const publicKey = async () =>
    (
      (await (await alice.fetch('/webPush/key')).json()) as {
        data: { publicKey: string };
      }
    ).data.publicKey;
  const deliver = (deviceId: string, userId: string) =>
    service.deliver(
      {
        device: { id: deviceId, userId },
        message: {
          title: 'Key change',
          body: '',
          url: appPath(app.config.get<string>('app.publicBasePath') ?? '/'),
          dedupeKey: `key-change:${randomBytes(4).toString('hex')}`,
        },
      },
      new AbortController().signal,
    );
  const old = subscription('key-change-old');
  const device = (await (await save(old)).json()).data;
  const userId = (await service.subscriptions.enabled()).find(
    (row) => row.id === device.id,
  )!.userId;
  const before = await publicKey();

  // Saved the way Settings › Notifications › Runtime settings saves them: through the configuration store.
  const change = await app.config.update!(
    [
      { op: 'set', path: 'push.privateKey', value: 'c'.repeat(64) },
      { op: 'set', path: 'push.contact', value: 'mailto:ops@example.org' },
    ],
    { expectedRevision: app.config.revisions!().store },
  );
  expect(change).toMatchObject({ takesEffect: 'now' });
  const after = await publicKey();
  expect(after).not.toBe(before);

  // The old subscription is refused without asking the push service, and kept for its browser to renew.
  await expect(deliver(device.id, userId)).resolves.toMatchObject({
    status: 'failed',
    disposition: 'never',
    error: { category: 'recipient' },
  });
  expect(transport.requests).not.toContain(old.subscription.endpoint);
  expect(await service.subscriptions.get(userId, device.id)).not.toBeNull();

  const renewed = subscription('key-change-new');
  expect((await save({ ...renewed, replaces: device.id })).status).toBe(200);
  await expect(deliver(device.id, userId)).resolves.toMatchObject({
    status: 'accepted',
  });
  const header = transport.authorization.get(renewed.subscription.endpoint)!;
  expect(header).toContain(`k=${after}`);
  const token = /t=([^,\s]+)/u.exec(header)![1]!;
  expect(
    JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()),
  ).toMatchObject({ sub: 'mailto:ops@example.org' });
});

test('retains a saved device when subscription initialization fails and reuses its identity on retry', async ({
  app,
  testApp,
}) => {
  const browser = await account(testApp, 'initialization');
  const service = app.container.resolve(webPushServiceToken);
  const initialized = vi.fn<AfterSubscribe>(async () => {
    if (initialized.mock.calls.length === 1)
      throw new Error('Initialization failed.');
  });
  const stop = service.afterSubscribe('failure-retry', initialized);
  try {
    const body = subscription('initialization');
    const post = () =>
      browser.fetch('/webPush/subscriptions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
    expect((await post()).status).toBe(500);
    const original = (
      await (await browser.fetch('/webPush/subscriptions')).json()
    ).data;
    expect(original).toHaveLength(1);
    const retry = await post();
    expect(retry.status).toBe(200);
    expect((await retry.json()).data.id).toBe(original[0].id);
    expect(
      (await (await browser.fetch('/webPush/subscriptions')).json()).data,
    ).toHaveLength(1);
    expect(initialized).toHaveBeenCalledTimes(2);
    expect(initialized.mock.calls[0]![1].id).toBe(
      initialized.mock.calls[1]![1].id,
    );
  } finally {
    stop();
  }
});

test('validates messages through the notification channel before queue submission', async ({
  app,
}) => {
  const notifications = app.container.resolve(notificationServiceToken);
  const service = app.container.resolve(webPushServiceToken);
  const validate = vi.spyOn(service, 'validateMessage');
  try {
    for (const message of [
      { body: '中'.repeat(1400), url: '/' },
      { body: '', url: 'https://evil.test/' },
    ]) {
      await expect(
        notifications.send({
          idempotencyKey: `invalid-${validate.mock.calls.length}`,
          messages: {
            webPush: {
              to: [{ id: 'device', userId: 'owner' }],
              title: 'Notice',
              dedupeKey: 'notice',
              ...message,
            },
          },
        }),
      ).rejects.toThrow();
    }
    expect(validate).toHaveBeenCalledTimes(2);
  } finally {
    validate.mockRestore();
  }
});

test('documents only actual responses with a shared device schema and list total', async ({
  app,
}) => {
  const router = new Hono();
  for (const route of deviceRoutes)
    router.route('/', await route.createRouter(app));
  expect(findUndeclaredApiRoutes(router)).toEqual([]);
  const doc = await generateApiDocument(router, {
    info: { title: 'Web Push', version: 'test' },
  });
  expect(findApiDocumentSchemaProblems(doc)).toEqual([]);
  expect(doc.components?.schemas).toHaveProperty('WebPushDevice');
  const paths = doc.paths!;
  for (const [path, method, statuses] of [
    ['/api/webPush/subscriptions', 'get', ['200', '401', '500']],
    [
      '/api/webPush/subscriptions',
      'post',
      ['200', '400', '401', '403', '404', '409', '500', '503'],
    ],
    [
      '/api/webPush/subscriptions/{id}',
      'patch',
      ['200', '400', '401', '403', '404', '500'],
    ],
    [
      '/api/webPush/subscriptions/{id}/test',
      'post',
      ['202', '400', '401', '403', '404', '429', '500', '503'],
    ],
  ] as const)
    expect(Object.keys(paths[path]![method]!.responses!)).toEqual(statuses);
  expect(Object.keys(paths['/api/webPush/key']!.get!.responses!)).toEqual([
    '200',
    '401',
    '500',
  ]);
  expect(
    Object.keys(paths['/api/webPush/subscriptions/{id}']!.delete!.responses!),
  ).toEqual(['204', '400', '401', '403', '404', '500']);
  expect(
    paths['/api/webPush/subscriptions/{id}/test']!.post!.responses!['400'],
  ).toMatchObject({
    description: expect.stringMatching(/expired.*VAPID/u),
  });
  expect(
    paths['/api/webPush/subscriptions/{id}']!.patch!.responses!['200'],
  ).toMatchObject({
    content: {
      'application/json': {
        schema: {
          properties: { data: { $ref: '#/components/schemas/WebPushDevice' } },
        },
      },
    },
  });
  expect(
    paths['/api/webPush/subscriptions']!.get!.responses!['200'],
  ).toMatchObject({
    content: {
      'application/json': {
        schema: { properties: { meta: { required: ['total'] } } },
      },
    },
  });
});

test('subscribes, manages and submits an encrypted test push in a standalone application', async ({
  testApp,
  app,
  expectCollection,
}) => {
  const subscribed = vi.fn<AfterSubscribe>(async () => undefined);
  const service = app.container.resolve(webPushServiceToken);
  const stop = service.afterSubscribe('application-baseline', subscribed);
  expect(() =>
    service.afterSubscribe('application-baseline', subscribed),
  ).toThrow();
  await expectCollection('webPushSubscriptions').toHaveField(
    'subscriptionSealed',
  );
  for (const [method, path] of [
    ['GET', '/key'],
    ['GET', '/subscriptions'],
    ['POST', '/subscriptions'],
    ['PATCH', '/subscriptions/device'],
    ['DELETE', '/subscriptions/device'],
    ['POST', '/subscriptions/device/test'],
  ]) {
    const refused = await testApp.request(`/webPush${path}`, { method });
    expect(refused.status).toBe(401);
    // Device answers are per person, refusals included, so no cache may keep them.
    expect(refused.headers.get('cache-control')).toBe('no-store');
  }
  const credentials = {
    email: 'browser@example.com',
    password: 'web-push-test-password',
  };
  expect(
    (
      await testApp.request('/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify({ ...credentials, name: 'Browser' }),
      })
    ).status,
  ).toBe(200);
  const browser = await signIn(testApp, credentials);
  const key = await (await browser.fetch('/webPush/key')).json();
  expect(key.data.publicKey).toHaveLength(87);
  const pair = createECDH('prime256v1');
  pair.generateKeys();
  const endpoint = 'https://fcm.googleapis.com/fcm/send/standalone';
  const result = await browser.fetch('/webPush/subscriptions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({
      name: 'Test browser',
      locale: 'fr-FR',
      subscription: {
        endpoint,
        keys: {
          p256dh: pair.getPublicKey().toString('base64url'),
          auth: randomBytes(16).toString('base64url'),
        },
      },
    }),
  });
  expect(result.status).toBe(200);
  const device = (await result.json()).data;
  expect(subscribed).toHaveBeenCalledExactlyOnceWith(
    expect.any(String),
    device,
  );
  expect(JSON.stringify(device)).not.toContain(endpoint);
  const list = await (await browser.fetch('/webPush/subscriptions')).json();
  expect(list.data).toHaveLength(1);
  expect(list.meta).toEqual({ total: 1 });
  const otherCredentials = {
    email: 'other-browser@example.com',
    password: 'web-push-other-test-password',
  };
  expect(
    (
      await testApp.request('/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify({ ...otherCredentials, name: 'Other browser' }),
      })
    ).status,
  ).toBe(200);
  const other = await signIn(testApp, otherCredentials);
  expect(
    (
      await other.fetch('/webPush/subscriptions', {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Other browser',
          locale: 'es-ES',
          subscription: {
            endpoint,
            keys: {
              p256dh: pair.getPublicKey().toString('base64url'),
              auth: randomBytes(16).toString('base64url'),
            },
          },
        }),
      })
    ).status,
  ).toBe(403);
  expect(
    (await (await other.fetch('/webPush/subscriptions')).json()).data,
  ).toEqual([]);
  expect(
    (
      await other.fetch(`/webPush/subscriptions/${device.id}/test`, {
        method: 'POST',
        headers: { origin: 'http://localhost' },
      })
    ).status,
  ).toBe(404);
  expect(
    (
      await other.fetch(`/webPush/subscriptions/${device.id}`, {
        method: 'PATCH',
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ enabled: false }),
      })
    ).status,
  ).toBe(404);
  expect(
    (
      await other.fetch(`/webPush/subscriptions/${device.id}`, {
        method: 'DELETE',
        headers: { origin: 'http://localhost' },
      })
    ).status,
  ).toBe(404);
  expect(
    (await (await browser.fetch('/webPush/subscriptions')).json()).data,
  ).toHaveLength(1);
  // Reidentification preserves device identity and invokes the same application initialization.
  const subscription = {
    endpoint,
    keys: {
      p256dh: pair.getPublicKey().toString('base64url'),
      auth: randomBytes(16).toString('base64url'),
    },
  };
  const ownerId = subscribed.mock.calls[0]![0];
  expect(
    (
      await service.subscribe(ownerId, {
        name: 'Test browser',
        locale: 'fr-FR',
        subscription,
      })
    ).id,
  ).toBe(device.id);
  expect(subscribed).toHaveBeenCalledTimes(2);
  stop();
  const saved = await service.subscribe(ownerId, {
    name: 'Test browser',
    locale: 'fr-FR',
    subscription: {
      endpoint,
      keys: {
        p256dh: pair.getPublicKey().toString('base64url'),
        auth: randomBytes(16).toString('base64url'),
      },
    },
  });
  expect(saved.id).toBe(device.id);
  expect(subscribed).toHaveBeenCalledTimes(2);
  const legacy = app.container.resolve(notificationServiceToken);
  const forwarded = vi.spyOn(app.container.resolve(coreService), 'sendDirect');
  const message = {
    to: [{ id: device.id, userId: ownerId }],
    title: 'Legacy notification',
    body: 'Test',
    url: '/main/',
    dedupeKey: 'legacy-test',
    requireDelivery: true,
  };
  try {
    const before = transport.requests.length;
    expect(
      await legacy.sendTransient({ channel: 'webPush', message }),
    ).toMatchObject([{ status: 'accepted' }]);
    expect(forwarded).toHaveBeenCalledWith({
      to: { channel: 'webPush' },
      message,
    });
    expect(transport.requests.slice(before)).toEqual([endpoint]);
  } finally {
    forwarded.mockRestore();
  }
  const post = () =>
    browser.fetch(`/webPush/subscriptions/${device.id}/test`, {
      method: 'POST',
      headers: { origin: 'http://localhost' },
    });
  const beforeTest = transport.requests.length;
  expect((await post()).status).toBe(202);
  expect(transport.requests.slice(beforeTest)).toEqual([endpoint]);
  expect((await post()).status).toBe(429);
  expect(
    (
      await browser.fetch(`/webPush/subscriptions/${device.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify({ enabled: false }),
      })
    ).status,
  ).toBe(200);
  expect(
    (
      await browser.fetch(`/webPush/subscriptions/${device.id}`, {
        method: 'DELETE',
        headers: { origin: 'http://localhost' },
      })
    ).status,
  ).toBe(204);
  const empty = await (await browser.fetch('/webPush/subscriptions')).json();
  expect(empty).toEqual({ data: [], meta: { total: 0 } });
});

for (const [name, outcome, status, reason] of [
  ['expired', 410, 400, 'PUSH_EXPIRED'],
  ['credentials', 403, 400, 'PUSH_GATEWAY_AUTH'],
  ['limited', 429, 503, 'PUSH_GATEWAY_LIMITED'],
  ['network', new Error('sensitive network detail'), 503, 'PUSH_NETWORK'],
] as const) {
  test(`reports ${name} separately when the gateway test fails`, async ({
    testApp,
  }) => {
    const browser = await account(testApp, name);
    const input = subscription(name);
    const saved = await browser.fetch('/webPush/subscriptions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify(input),
    });
    expect(saved.status).toBe(200);
    const device = (await saved.json()).data;
    transport.outcome.set(input.subscription.endpoint, outcome);
    const response = await browser.fetch(
      `/webPush/subscriptions/${device.id}/test`,
      {
        method: 'POST',
        headers: { origin: 'http://localhost' },
      },
    );
    expect(response.status).toBe(status);
    const body = await response.text();
    expect(JSON.parse(body)).toMatchObject({
      error: { reason },
    });
    expect(body).not.toContain(input.subscription.endpoint);
    expect(body).not.toContain('sensitive network detail');
    const list = await browser.fetch('/webPush/subscriptions');
    const rows = (await list.json()).data;
    expect(rows).toHaveLength(name === 'expired' ? 0 : 1);
  });
}

for (const change of ['paused', 'removed'] as const) {
  test(`reports a device ${change} after the test starts without contacting the gateway`, async ({
    app,
    testApp,
  }) => {
    const browser = await account(testApp, `test-${change}`);
    const input = subscription(`test-${change}`);
    const headers = {
      'content-type': 'application/json',
      origin: 'http://localhost',
    };
    const saved = await browser.fetch('/webPush/subscriptions', {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
    });
    expect(saved.status).toBe(200);
    const { id } = (await saved.json()).data;
    const path = `/webPush/subscriptions/${id}`;
    const notifications = app.container.resolve(coreService);
    const sendDirect = notifications.sendDirect.bind(notifications);
    const intercept = vi
      .spyOn(notifications, 'sendDirect')
      .mockImplementationOnce(async (message) => {
        const response =
          change === 'paused'
            ? await browser.fetch(path, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ enabled: false }),
              })
            : await browser.fetch(path, { method: 'DELETE', headers });
        expect(response.status).toBe(change === 'paused' ? 200 : 204);
        return sendDirect(message);
      });
    try {
      const tested = await browser.fetch(`${path}/test`, {
        method: 'POST',
        headers,
      });
      expect(tested.status).toBe(change === 'paused' ? 503 : 400);
      expect(await tested.json()).toMatchObject({
        error: { reason: change === 'paused' ? 'PUSH_PAUSED' : 'PUSH_EXPIRED' },
      });
      expect(transport.requests).not.toContain(input.subscription.endpoint);
    } finally {
      intercept.mockRestore();
    }
  });
}
