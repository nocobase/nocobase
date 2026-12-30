import { expect, it, vi } from 'vitest';
import {
  createTestNotificationRuntime,
  MemoryNotificationDeliveryStore,
  MemoryNotificationPreferenceStore,
  MemoryNotificationTemplateStore,
} from '../src/testing.js';
import {
  NotificationTemplateInvalidError,
  renderTemplateText,
  findUnknownPlaceholders,
} from '../src/index.js';

const definition = {
  id: 'order.created',
  contributor: 'orders',
  category: 'Orders',
  name: 'Order',
  trigger: 'Created',
  recipients: 'Owner',
  businessRule: 'Once',
  languagePolicy: 'User',
  locales: ['en-US', 'zh-CN'],
  variables: [{ name: 'name', description: 'Name' }],
  channels: { email: 'on' } as const,
  defaults: (locale: string) => ({
    title: locale + ' {{name}}',
    body: 'Order',
  }),
  sample: { name: 'Alice' },
};
it('renders once, locks lazy stores and keeps direct messages out of storage', async () => {
  const runtime = createTestNotificationRuntime({
    preset: 'default',
    users: { u1: { email: 'owner@example.test', locale: 'zh-CN' } },
  });
  const store = new MemoryNotificationDeliveryStore();
  const delivery = vi.fn(() => store);
  const preference = vi.fn(() => new MemoryNotificationPreferenceStore());
  const template = vi.fn(() => new MemoryNotificationTemplateStore());
  runtime.useDeliveryStore(delivery);
  runtime.usePreferenceStore(preference);
  runtime.useTemplateStore(template);
  runtime.templates.register(definition);
  expect(template).not.toHaveBeenCalled();
  const key = { template: definition.id, locale: 'zh-CN' };
  const sink = vi.fn();
  runtime.logs.addSink({ name: 'test', write: sink });
  runtime.logs.addSink({
    name: 'broken',
    write() {
      throw new Error('offline');
    },
  });
  try {
    expect(
      await runtime.templates.save({
        ...key,
        title: 'Hi {{name}}',
        expectedRevision: 0,
      }),
    ).toEqual({ status: 'saved', revision: 1 });
    expect(
      await runtime.templates.save({
        ...key,
        title: 'Stale',
        expectedRevision: 0,
      }),
    ).toEqual({ status: 'conflict' });
    expect((await runtime.templates.preview(key))?.content.title).toBe(
      'Hi Alice',
    );
    await expect(
      runtime.templates.preview({ ...key, draft: { title: '{{secret}}' } }),
    ).rejects.toBeInstanceOf(NotificationTemplateInvalidError);
    await runtime.start();
    for (const change of [
      () => runtime.useDeliveryStore(delivery),
      () => runtime.usePreferenceStore(preference),
      () => runtime.useTemplateStore(template),
    ])
      expect(change).toThrow(/before starting/);
    const input = {
      to: { users: ['u1', 'u1'] },
      template: definition.id,
      data: { name: '{{name}}' },
      idempotencyKey: 'order-1',
    };
    const result = await runtime.send(input);
    expect(result.notificationId).toBeTruthy();
    expect((await runtime.send(input)).deduplicated).toBe(true);
    const direct = await runtime.sendDirect({
      to: { channel: 'email', recipients: ['owner@example.test'] },
      template: definition.id,
      data: { name: 'Alice' },
    });
    expect(direct.results[0].status).toBe('accepted');
    expect(runtime.sent.map((row) => [row.mode, row.title])).toEqual([
      ['reliable', 'Hi {{name}}'],
      ['direct', 'en-US Alice'],
    ]);
    const page = await runtime.logs.listDeliveries({});
    expect(page.items).toHaveLength(1);
    expect(await store.getDelivery(page.items[0].delivery.id)).toMatchObject({
      recipientSnapshot: {},
      messageSnapshot: {},
    });
    expect(sink.mock.calls.map(([e]) => e.mode)).toEqual([
      'reliable',
      'direct',
    ]);
    expect(JSON.stringify([page, sink.mock.calls])).not.toMatch(
      /owner@example|Alice|Hi /,
    );
    await runtime.send({ ...input, idempotencyKey: 'order-2' });
    expect(
      await runtime.logs.listDispatches({ template: 'unrelated', limit: 1 }),
    ).toEqual({ items: [] });
    const first = await runtime.logs.listDispatches({
      template: definition.id,
      limit: 1,
    });
    expect(first.items).toHaveLength(1);
    expect(first.nextCursor).toBeDefined();
    for (const factory of [delivery, preference, template])
      expect(factory).toHaveBeenCalledOnce();
    expect(
      await runtime.templates.reset({ ...key, expectedRevision: 1 }),
    ).toEqual({ status: 'saved', revision: 2 });
  } finally {
    await runtime.close();
  }
});
it('rejects ambiguous and sensitive sends before writing', async () => {
  const runtime = createTestNotificationRuntime({ preset: 'default' });
  runtime.templates.register({ ...definition, deliveryMode: 'direct-only' });
  const to = { channel: 'in-app' };
  try {
    expect(() => runtime.send({ to, template: definition.id })).toThrow(
      expect.objectContaining({ code: 'NOTIFICATION_TEMPLATE_DIRECT_ONLY' }),
    );
    for (const field of ['source', 'idempotencyKey'])
      await expect(
        runtime.sendDirect({ to, message: {}, [field]: 'secret' }),
      ).rejects.toMatchObject({ code: 'NOTIFICATION_DIRECT_INVALID' });
    await expect(
      runtime.send({
        to: { ...to, recipients: ['external'] },
        content: { title: 't', body: 'b' },
      }),
    ).rejects.toMatchObject({
      code: 'NOTIFICATION_EXTERNAL_RECIPIENTS_UNSUPPORTED',
    });
    await expect(
      runtime.send({
        to: { users: ['u'] },
        content: { title: 't', body: 'b' },
      } as never),
    ).rejects.toMatchObject({ code: 'NOTIFICATION_CHANNEL_TYPES_REQUIRED' });
    expect((await runtime.logs.listDispatches()).items).toEqual([]);
  } finally {
    await runtime.close();
  }
});
it('only resolves own properties and removes unused links', () => {
  expect(
    renderTemplateText('Hi {{user.name}}\n\n{{targetUrl}}', {
      user: { name: '{{secret}}' },
      secret: 'private',
    }),
  ).toBe('Hi {{secret}}');
  expect(findUnknownPlaceholders('{{bad}} {{', ['name'])).toEqual([
    'bad',
    '{{',
  ]);
});
