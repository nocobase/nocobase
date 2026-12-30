import { notificationServiceToken as currentServiceToken } from '@nocobase/notification';
import { notificationRuntimeToken } from '../server/runtime.js';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect, vi } from 'vitest';

import { notificationServiceToken } from '../server/tokens.js';
import { createStandaloneServer } from './fixtures/app/server/standalone.js';
import {
  fixtureAudit,
  fixtureSent,
  fixtureTemplate,
} from './fixtures/app/server/runtime.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  // A configuration store, so runtime settings can be saved on the page.
  config: { config: { store: { type: 'memory' } } },
});

const json = (method: string, value: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json', origin: 'http://localhost' },
  body: JSON.stringify(value),
});

async function account(testApp: Parameters<typeof signIn>[0], name: string) {
  const credentials = {
    email: `${name}@example.com`,
    password: 'notification-test-password',
  };
  expect(
    (
      await testApp.request(
        '/auth/sign-up/email',
        json('POST', { ...credentials, name }),
      )
    ).status,
  ).toBe(200);
  return signIn(testApp, credentials);
}

test('checks notification read and manage on settings routes, and preferences only need a session', async ({
  app,
  testApp,
  request,
}) => {
  expect((await request('/notifications/channels')).status).toBe(401);
  expect((await request('/notifications/preferences')).status).toBe(401);

  const person = await account(testApp, 'notify-admin');
  const authz = app.container.resolve(authorizationToken);
  const grant = async (key: string, actions: string[]) => {
    await authz.permissionSets.create({
      key,
      grants: [
        {
          resource: { type: 'resource', id: 'notification' },
          actions: actions.map((action) => ({ action })),
        },
      ],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: person.user.id },
      permissionSet: key,
    });
  };
  const reads = [
    '/notifications/channels',
    '/notifications/templates',
    '/notifications/templates/fixture.assigned',
    '/notifications/dispatches',
    '/notifications/kinds',
    '/notifications/kinds/fixture.assigned',
    '/notifications/deliveries',
    '/notifications/logs',
    '/notifications/runtimeSettings',
  ];
  const test = () =>
    person.fetch('/notifications/channels/fixture/test', json('POST', {}));

  for (const path of reads) {
    const denied = await person.fetch(path);
    expect(denied.status).toBe(403);
    expect(await denied.json()).toMatchObject({
      error: { reason: 'AUTHORIZATION_DENIED' },
    });
  }
  expect((await test()).status).toBe(403);
  // Personal preferences need no grant.
  const preferences = await person.fetch('/notifications/preferences');
  expect(preferences.status).toBe(200);
  expect((await preferences.json()).data).toMatchObject({
    channelTypes: ['fixture-user'],
    kinds: [
      {
        id: 'fixture.assigned',
        channels: [
          {
            type: 'fixture-user',
            policy: 'on',
            adjustable: true,
            enabled: true,
          },
        ],
      },
    ],
  });

  await grant('notification-readers', ['read']);
  for (const path of reads)
    expect({ path, status: (await person.fetch(path)).status }).toEqual({
      path,
      status: 200,
    });
  const channels = await (await person.fetch('/notifications/channels')).json();
  expect(channels.data).toEqual([
    expect.objectContaining({
      name: 'fixture',
      type: 'fixture-user',
      contributor: '@nocobase/fixture-channel',
      // The label's translation key is resolved on the server, in the request's language.
      summary: [{ label: 'Test notification', value: '••••', status: 'set' }],
      issues: [
        { message: 'Rotate the fixture token yearly.', blocksTest: false },
      ],
      testable: true,
      reachesUsers: true,
    }),
  ]);
  expect(JSON.stringify(channels)).not.toContain('secret-token');
  expect(channels.meta.delivery.retry).toMatchObject({ maxAttempts: 1 });
  // The fixture type declares its token, and the configuration lets its channels be added on the page.
  expect(channels.meta.channelTypes).toContainEqual({
    type: 'fixture-user',
    channelType: 'fixture-user',
    fields: [expect.objectContaining({ key: 'token', input: 'secret' })],
    addable: true,
  });

  expect((await test()).status).toBe(403);
  expect(
    (
      await person.fetch(
        '/notifications/deliveries/missing/retry',
        json('POST', { reason: 'Fixed' }),
      )
    ).status,
  ).toBe(403);

  await grant('notification-managers', ['manage']);
  // Changing the configuration takes `configure`, which neither reading nor managing grants.
  for (const [path, method, body] of [
    [
      '/notifications/channels',
      'POST',
      { name: 'ops', type: 'fixture-user', values: {} },
    ],
    [
      '/notifications/channels/fixture',
      'PATCH',
      { revision: '0', enabled: false },
    ],
    ['/notifications/channels/fixture', 'DELETE', undefined],
    ['/notifications/runtimeSettings', 'PATCH', { revision: '0', values: {} }],
  ] as const)
    expect({
      path,
      method,
      status: (
        await person.fetch(
          path,
          body === undefined
            ? { method, headers: { origin: 'http://localhost' } }
            : json(method, body),
        )
      ).status,
    }).toEqual({ path, method, status: 403 });
  const tested = await test();
  expect(tested.status).toBe(200);
  await vi.waitFor(() =>
    expect(fixtureSent).toContainEqual({
      recipient: { userId: person.user.id },
      title: 'Test notification',
      token: 'secret-token',
    }),
  );
  const testLog = await vi.waitFor(async () => {
    const page = await (
      await person.fetch(`/notifications/deliveries?q=${person.user.id}`)
    ).json();
    expect(page.data[0]?.delivery.status).toBe('accepted');
    return page;
  });
  expect(testLog.data).toEqual([
    expect.objectContaining({
      sourceType: 'notification.test',
      sourceReferenceId: 'fixture',
      delivery: expect.objectContaining({
        recipientKey: person.user.id,
        status: 'accepted',
      }),
    }),
  ]);
});

test('applies saved retries and rate limits to the next delivery and request without a restart', async ({
  app,
  testApp,
}) => {
  const person = await account(testApp, 'notify-configurer');
  const authz = app.container.resolve(authorizationToken);
  await authz.permissionSets.create({
    key: 'notification-configurers',
    grants: [
      {
        resource: { type: 'resource', id: 'notification' },
        actions: ['read', 'manage', 'configure'].map((action) => ({ action })),
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: { type: 'user', id: person.user.id },
    permissionSet: 'notification-configurers',
  });
  const settings = await (
    await person.fetch('/notifications/runtimeSettings')
  ).json();
  const saved = await person.fetch(
    '/notifications/runtimeSettings',
    json('PATCH', {
      revision: settings.data.configuration.revision,
      values: {
        'notification.logs.retentionDays': 0,
        'notification.logs.pruneBatchSize': 15,
        'notification.retry.maxAttempts': 4,
        'notification.retry.intervalMs': 2_000,
        'notification.rateLimits.channelTest': { max: 1, windowMs: 60_000 },
      },
    }),
  );
  expect(saved.status).toBe(200);
  await expect(saved.json()).resolves.toMatchObject({
    data: { takesEffect: 'now' },
  });
  // Deliveries retry by the saved settings from now on.
  expect(
    app.container.resolve(notificationRuntimeToken).deliverySettings().retry,
  ).toMatchObject({ maxAttempts: 4, intervalMs: 2_000 });
  // The next test send counts against the saved limit.
  const send = () =>
    person.fetch('/notifications/channels/fixture/test', json('POST', {}));
  expect((await send()).status).not.toBe(429);
  expect((await send()).status).toBe(429);
  // A higher limit, which the next request uses at once.
  const current = await (
    await person.fetch('/notifications/runtimeSettings')
  ).json();
  expect(app.config.get('notification.logs.retentionDays')).toBe(0);
  expect(app.config.get('notification.logs.pruneBatchSize')).toBe(15);
  expect(
    (
      await person.fetch(
        '/notifications/runtimeSettings',
        json('PATCH', {
          revision: current.data.configuration.revision,
          values: {
            'notification.rateLimits.channelTest': {
              max: 100,
              windowMs: 60_000,
            },
          },
        }),
      )
    ).status,
  ).toBe(200);
  expect((await send()).status).not.toBe(429);
});

test('adds, edits, disables and deletes a channel that delivers at once, without a restart', async ({
  app,
  testApp,
}) => {
  const person = await account(testApp, 'notify-channels');
  const authz = app.container.resolve(authorizationToken);
  await authz.permissionSets.create({
    key: 'notification-channel-admins',
    grants: [
      {
        resource: { type: 'resource', id: 'notification' },
        actions: ['read', 'manage', 'configure'].map((action) => ({ action })),
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: { type: 'user', id: person.user.id },
    permissionSet: 'notification-channel-admins',
  });
  const revision = async () =>
    (await (await person.fetch('/notifications/channels')).json()).meta
      .configuration.revision as string;
  const names = async () =>
    (
      (await (await person.fetch('/notifications/channels')).json()).data as {
        name: string;
      }[]
    ).map((channel) => channel.name);
  const kindChannels = async () =>
    (
      (
        await (
          await person.fetch('/notifications/kinds/fixture.assigned')
        ).json()
      ).data.channels as { name: string }[]
    ).map((channel) => channel.name);
  const test = () =>
    person.fetch('/notifications/channels/live/test', json('POST', {}));
  /** Sends a test through the channel and answers the token of the instance that sent it. */
  const testToken = async () => {
    const before = fixtureSent.length;
    expect((await test()).status).toBe(200);
    return vi.waitFor(() => {
      expect(fixtureSent.length).toBeGreaterThan(before);
      return fixtureSent.at(-1)?.token;
    });
  };

  const created = await person.fetch(
    '/notifications/channels',
    json('POST', {
      name: 'live',
      type: 'fixture-user',
      values: { token: 'first' },
    }),
  );
  expect(created.status).toBe(201);
  await expect(created.json()).resolves.toMatchObject({
    data: { takesEffect: 'now' },
  });
  expect(await names()).toContain('live');
  expect(await kindChannels()).toContain('live');
  expect(await testToken()).toBe('first');

  const edited = await person.fetch(
    '/notifications/channels/live',
    json('PATCH', { revision: await revision(), values: { token: 'second' } }),
  );
  expect(edited.status).toBe(200);
  await expect(edited.json()).resolves.toMatchObject({
    data: { takesEffect: 'now' },
  });
  expect(await testToken()).toBe('second');

  const sentBefore = fixtureSent.length;
  expect(
    (
      await person.fetch(
        '/notifications/channels/live',
        json('PATCH', { revision: await revision(), enabled: false }),
      )
    ).status,
  ).toBe(200);
  expect((await test()).status).toBe(404);
  expect(fixtureSent).toHaveLength(sentBefore);

  const deleted = await person.fetch('/notifications/channels/live', {
    method: 'DELETE',
    headers: { origin: 'http://localhost' },
  });
  expect(deleted.status).toBe(200);
  await expect(deleted.json()).resolves.toMatchObject({
    data: { takesEffect: 'now' },
  });
  expect(await names()).not.toContain('live');
  expect(await kindChannels()).not.toContain('live');
  expect((await test()).status).toBe(404);
});

test('filters and pages the delivery log, and retries a failed delivery with its reason', async ({
  app,
  testApp,
}) => {
  const person = await account(testApp, 'notify-operator');
  const authz = app.container.resolve(authorizationToken);
  await authz.permissionSets.create({
    key: 'notification-operators',
    grants: [
      {
        resource: { type: 'resource', id: 'notification' },
        actions: [{ action: 'read' }, { action: 'manage' }],
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: { type: 'user', id: person.user.id },
    permissionSet: 'notification-operators',
  });
  const notification = app.container.resolve(notificationServiceToken);
  for (let index = 0; index < 5; index += 1)
    await notification.notify('fixture.assigned', {
      to: [`user-${index}`],
      data: { title: index === 2 ? 'fail once' : `Task ${index}` },
      // One send names its record; the others leave the source to the kind, as sends did before labels.
      ...(index === 2
        ? {
            source: {
              type: 'purchaseOrder',
              referenceId: 'order-2',
              label: ' PO-000002 ',
              path: '/orders/order-2',
            },
          }
        : {}),
      idempotencyKey: `fixture-${index}`,
    });

  await vi.waitFor(
    async () => {
      const page = await (
        await person.fetch('/notifications/deliveries?kind=fixture.assigned')
      ).json();
      expect(page.meta.statusCounts).toMatchObject({ accepted: 4, failed: 1 });
    },
    { timeout: 10_000 },
  );
  const seen: string[] = [];
  let pageToken: string | undefined;
  do {
    const page = await (
      await person.fetch(
        `/notifications/deliveries?kind=fixture.assigned&pageSize=2${pageToken ? `&pageToken=${pageToken}` : ''}`,
      )
    ).json();
    seen.push(
      ...page.data.map(
        (item: { delivery: { id: string } }) => item.delivery.id,
      ),
    );
    expect(page.meta.statusCounts).toMatchObject({ accepted: 4, failed: 1 });
    pageToken = page.meta.nextPageToken;
  } while (pageToken);
  expect(seen).toHaveLength(5);
  expect(new Set(seen).size).toBe(5);
  // Pages by number cover the same deliveries, and say how many match.
  const numbered: string[] = [];
  for (const page of [1, 2, 3]) {
    const listed = await (
      await person.fetch(
        `/notifications/deliveries?kind=fixture.assigned&pageSize=2&page=${page}`,
      )
    ).json();
    expect(listed.meta).toMatchObject({ total: 5, page, pageSize: 2 });
    numbered.push(
      ...listed.data.map(
        (item: { delivery: { id: string } }) => item.delivery.id,
      ),
    );
  }
  expect(numbered).toEqual(seen);
  expect(
    (
      await (
        await person.fetch(
          '/notifications/deliveries?kind=fixture.assigned&status=failed',
        )
      ).json()
    ).meta.total,
  ).toBe(1);

  const failed = await (
    await person.fetch(
      '/notifications/deliveries?status=failed&channel=fixture',
    )
  ).json();
  expect(failed.data).toHaveLength(1);
  const deliveryId = failed.data[0].delivery.id as string;
  expect(failed.data[0]).toMatchObject({
    kind: 'fixture.assigned',
    sourceType: 'purchaseOrder',
    sourceReferenceId: 'order-2',
    sourceLabel: 'PO-000002',
    sourcePath: '/orders/order-2',
    delivery: { recipientKey: 'user-2' },
  });
  // The log finds a send by its source label, and a send without one keeps showing its type alone.
  const byLabel = await (
    await person.fetch('/notifications/deliveries?q=PO-000002')
  ).json();
  expect(
    byLabel.data.map((item: { delivery: { id: string } }) => item.delivery.id),
  ).toEqual([deliveryId]);
  expect(
    (
      await (
        await person.fetch(`/notifications/deliveries/${deliveryId}`)
      ).json()
    ).data,
  ).toMatchObject({ sourceLabel: 'PO-000002', sourcePath: '/orders/order-2' });
  const unlabeled = (
    await (await person.fetch('/notifications/deliveries?q=user-0')).json()
  ).data[0];
  expect(unlabeled.sourceType).toEqual(expect.any(String));
  expect(unlabeled).not.toHaveProperty('sourceLabel');
  expect(unlabeled).not.toHaveProperty('sourcePath');
  // The channel list says when the latest failure happened, so a dismissed banner knows a newer one.
  const listed = await (await person.fetch('/notifications/channels')).json();
  expect(
    listed.data.find((item: { name: string }) => item.name === 'fixture')
      .last24h,
  ).toMatchObject({
    failed: 1,
    lastFailedAt: failed.data[0].delivery.updatedAt,
  });
  expect(
    (
      await person
        .fetch(
          `/notifications/deliveries?q=user-2&from=${encodeURIComponent('2000-01-01T00:00:00Z')}&to=${encodeURIComponent('2000-01-02T00:00:00Z')}`,
        )
        .then((response) => response.json())
    ).data,
  ).toEqual([]);

  const retry = (body: unknown) =>
    person.fetch(
      `/notifications/deliveries/${deliveryId}/retry`,
      json('POST', body),
    );
  expect((await retry({})).status).toBe(400);
  expect((await retry({ reason: '   ' })).status).toBe(400);
  const retried = await retry({ reason: 'Provider fixed' });
  expect(retried.status).toBe(200);
  const details = (await retried.json()).data;
  // The retry is a new attempt, run by the jobs like the first one.
  const settled = await vi.waitFor(async () => {
    const current = (
      await (
        await person.fetch(`/notifications/deliveries/${deliveryId}`)
      ).json()
    ).data;
    expect(current.attempts).toHaveLength(2);
    return current;
  });
  expect(settled.retryAudits).toHaveLength(1);
  expect(details.delivery.id).toBe(deliveryId);
  expect(details.retryAudits).toEqual([
    expect.objectContaining({
      resolution: expect.objectContaining({ reason: 'Provider fixed' }),
    }),
  ]);
  const accepted = await (
    await person.fetch('/notifications/deliveries?status=accepted&pageSize=1')
  ).json();
  expect(
    (
      await person.fetch(
        `/notifications/deliveries/${accepted.data[0].delivery.id as string}/retry`,
        json('POST', { reason: 'Again' }),
      )
    ).status,
  ).toBe(409);
  expect(
    (
      await person.fetch(
        '/notifications/deliveries/missing/retry',
        json('POST', { reason: 'Again' }),
      )
    ).status,
  ).toBe(404);
});

test('saves preferences, refuses a required channel, and documents every route', async ({
  app,
  testApp,
}) => {
  const person = await account(testApp, 'notify-person');
  const saved = await person.fetch(
    '/notifications/preferences',
    json('PUT', {
      items: [
        {
          kind: 'fixture.assigned',
          channelType: 'fixture-user',
          enabled: false,
        },
      ],
    }),
  );
  expect(saved.status).toBe(200);
  expect((await saved.json()).data.kinds[0].channels[0].enabled).toBe(false);
  const result = await app.container
    .resolve(notificationServiceToken)
    .notify('fixture.assigned', {
      to: [person.user.id],
      data: { title: 'Muted' },
    });
  expect(result.send).toBeUndefined();
  expect(result.skipped).toEqual([
    {
      userId: person.user.id,
      channelType: 'fixture-user',
      reason: 'preference',
    },
  ]);
  const unknown = await person.fetch(
    '/notifications/preferences',
    json('PUT', {
      items: [{ kind: 'fixture.assigned', channelType: 'sms', enabled: true }],
    }),
  );
  expect(unknown.status).toBe(400);
  expect(await unknown.json()).toMatchObject({
    error: { reason: 'NOTIFICATION_PREFERENCE_UNKNOWN' },
  });

  expect(
    findUndeclaredApiRoutes(app).filter(({ path }) =>
      path.includes('/notifications'),
    ),
  ).toEqual([]);
  const document = await generateApiDocument(app, {
    info: { title: 'test', version: '0.0.0' },
  });
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});

test('audits who saved the text of a kind, and a conflicting save as a failure', async ({
  app,
  testApp,
}) => {
  const person = await account(testApp, 'notify-editor');
  const authz = app.container.resolve(authorizationToken);
  await authz.permissionSets.create({
    key: 'notification-editor',
    grants: [
      {
        resource: { type: 'resource', id: 'notification' },
        actions: [{ action: 'read' }, { action: 'manage' }],
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: { type: 'user', id: person.user.id },
    permissionSet: 'notification-editor',
  });
  const runtime = app.container.resolve(notificationRuntimeToken);
  await runtime.savePreferences('no-mail@example.test', [
    { kind: 'fixture.assigned', channelType: 'fixture-user', enabled: false },
  ]);
  const result = await runtime.notify('fixture.assigned', {
    to: ['no-mail@example.test'],
    data: { title: 'Skipped' },
  });
  const list = await (await person.fetch('/notifications/dispatches')).json();
  const id = list.data[0].log.id;
  const details = await person.fetch('/notifications/dispatches/' + id);
  expect(details.status).toBe(200);
  const dispatch = (await details.json()).data;
  expect(dispatch.skippedSummary).toEqual({ preference: 1 });
  expect(dispatch.skipped).toHaveLength(result.skipped.length);
  expect(JSON.stringify(dispatch.skipped)).not.toContain(
    'no-mail@example.test',
  );
  // The filter finds a send that reached nobody, pages by number, and the detail names the people left out.
  await runtime.savePreferences(person.user.id, [
    { kind: 'fixture.assigned', channelType: 'fixture-user', enabled: false },
  ]);
  const { notificationId } = await app.container
    .resolve(currentServiceToken)
    .send({
      to: { users: [person.user.id] },
      template: 'fixture.assigned',
      data: { title: 'Skipped' },
    });
  const filtered = await person.fetch(
    '/notifications/dispatches?skipped=true&pageSize=1&q=' + notificationId,
  );
  expect(await filtered.json()).toMatchObject({
    data: [
      {
        log: { id: notificationId },
        deliveries: [],
        skippedSummary: { preference: 1 },
      },
    ],
    meta: { total: 1, page: 1, pageSize: 1 },
  });
  expect(
    (
      await (
        await person.fetch('/notifications/dispatches/' + notificationId)
      ).json()
    ).data.skipped,
  ).toEqual([
    {
      userId: person.user.id,
      userName: expect.any(String),
      channelType: 'fixture-user',
      reason: 'preference',
    },
  ]);
  expect(
    (await person.fetch('/notifications/dispatches?skipped=maybe')).status,
  ).toBe(400);
  const old = await person.fetch('/notifications/kinds/fixture.editable');
  expect(old.headers.get('Deprecation')).toBe('true');
  expect(old.headers.get('Link')).toContain(
    '/notifications/templates/fixture.editable>',
  );
  const save = (revision: number) =>
    person.fetch(
      '/notifications/kinds/fixture.editable/template',
      json('PUT', {
        locale: 'en-US',
        revision,
        overrides: { title: 'Secret plan', body: 'Secret body' },
      }),
    );
  fixtureAudit.length = 0;

  expect((await save(fixtureTemplate.revision)).status).toBe(200);
  expect((await save(0)).status).toBe(409);

  await vi.waitFor(() =>
    expect(
      fixtureAudit.filter(
        ({ operationName }) =>
          operationName === 'Update the text of a notification kind',
      ),
    ).toHaveLength(2),
  );
  const [saved, conflict] = fixtureAudit.filter(
    ({ operationName }) =>
      operationName === 'Update the text of a notification kind',
  );
  expect(saved).toMatchObject({
    action: 'update',
    resource: 'settings:notification',
    outcome: 'success',
    actor: { type: 'user', userId: person.user.id },
    targets: [
      {
        collection: 'notificationKinds',
        key: { kind: 'fixture.editable', locale: 'en-US', revision: 0 },
      },
    ],
  });
  expect(conflict).toMatchObject({
    outcome: 'failure',
    status: 409,
    actor: { type: 'user', userId: person.user.id },
  });
  const path = '/notifications/templates/fixture.editable';
  const edit = { locale: 'en-US', revision: fixtureTemplate.revision };
  expect(
    (
      await person.fetch(
        path,
        json('PUT', { ...edit, overrides: { title: 'Secret plan' } }),
      )
    ).status,
  ).toBe(200);
  expect((await person.fetch(path, json('DELETE', edit))).status).toBe(409);
  expect(
    (
      await person.fetch(
        path,
        json('DELETE', { ...edit, revision: fixtureTemplate.revision }),
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await person.fetch(
        path + '/preview',
        json('POST', { locale: 'en-US', draft: { body: 'Secret body' } }),
      )
    ).status,
  ).toBe(200);
  await vi.waitFor(() =>
    expect(
      fixtureAudit.some(
        (e) => e.operationName === 'Preview a notification template',
      ),
    ).toBe(true),
  );
  expect(JSON.stringify(fixtureAudit)).not.toMatch(/Secret (plan|body)/u);
  // The fixture captures bodies for every route; this one keeps neither the title nor the body, saved or refused.
  for (const event of [saved, conflict]) {
    expect(event?.request).toBeUndefined();
    expect(JSON.stringify(event)).not.toMatch(/Secret (plan|body)/u);
  }
});
