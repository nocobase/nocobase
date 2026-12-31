import { expect, it, vi } from 'vitest';
import { ServiceContainer } from '@nocobase/service-provider';
import { createLogger } from '@nocobase/logging';
import { NotificationServiceFacade } from '../src/runtime.js';
import {
  InlineJobExecutor,
  createTestNotificationRuntime,
  createFakeChannel,
  MemoryNotificationDeliveryStore,
  MemoryNotificationPreferenceStore,
  MemoryNotificationTemplateStore,
} from '../src/testing.js';
import {
  NotificationTemplateInvalidError,
  renderTemplateText,
  findUnknownPlaceholders,
  hasPlaceholder,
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
it('validates static locales before registration and inherits wildcard overrides', async () => {
  const app = createTestNotificationRuntime({ preset: 'default' });
  const { locales: _locales, ...base } = definition;
  try {
    for (const title of ['{{unknown}}', '{{broken'])
      expect(() =>
        app.templates.register({
          ...base,
          defaults: { en: { title, body: 'Order' } },
        }),
      ).toThrow(NotificationTemplateInvalidError);
    app.templates.register({
      ...base,
      defaults: { en: { title: 'Order', body: 'Text' } },
    });
    const key = { template: base.id, locale: 'en', expectedRevision: 0 };
    await app.templates.save({ ...key, title: 'Global' });
    await app.templates.save({ ...key, channelType: 'email', body: 'Email' });
    expect(
      (await app.templates.preview({ ...key, channelType: 'email' }))?.content,
    ).toMatchObject({ title: 'Global', body: 'Email' });
  } finally {
    await app.close();
  }
});
it('shares one text across channels with optional overrides in the default store', async () => {
  const app = createTestNotificationRuntime({
    preset: 'default',
    users: { u: { email: 'u@example.test' } },
  });
  const key = { template: definition.id, locale: 'en-US' };
  const email = { ...key, channelType: 'email' };
  const summary = () => app.templates.templateSummary(definition.id);
  const preview = (input: Parameters<typeof app.templates.preview>[0]) =>
    app.templates.preview(input);
  try {
    app.templates.register({
      ...definition,
      channels: { email: 'on', 'in-app': 'on' },
      channelOverrides: true,
    });
    app.templates.register({ ...definition, id: 'order.plain' });
    expect(await app.templates.templateSummary('order.plain')).toEqual({
      customized: false,
      customizedLocales: [],
      channels: [],
    });
    expect(await summary()).toEqual({
      customized: false,
      customizedLocales: [],
      channels: [],
    });
    expect((await preview(email))?.content).toMatchObject({
      title: 'en-US Alice',
      body: 'Order',
    });

    const shared = { title: 'Shared {{name}}', body: 'Shared body' };
    await app.templates.save({ ...key, ...shared, expectedRevision: 0 });
    expect(await summary()).toEqual({
      customized: true,
      customizedLocales: ['en-US'],
      channels: [],
    });
    await app.templates.save({
      ...email,
      title: 'Email {{name}}',
      expectedRevision: 0,
    });
    // With both parts overridden, the editor still shows the shared text and falls back to it for a cleared part.
    await app.templates.save({
      ...email,
      body: 'Email body',
      expectedRevision: 1,
    });
    expect(await preview(email)).toMatchObject({
      edition: { defaults: shared },
      content: { title: 'Email Alice', body: 'Email body' },
    });
    expect(
      await preview({ ...email, draft: { title: 'Email {{name}}', body: '' } }),
    ).toMatchObject({
      content: { title: 'Email Alice', body: 'Shared body' },
    });
    expect(
      await preview({ ...email, draft: { title: '', body: 'Email body' } }),
    ).toMatchObject({
      content: { title: 'Shared Alice', body: 'Email body' },
    });
    await app.templates.save({ ...email, body: null, expectedRevision: 2 });
    await app.templates.save({
      ...key,
      locale: 'zh-CN',
      channelType: 'in-app',
      body: 'zh in-app',
      expectedRevision: 0,
    });
    expect(await summary()).toEqual({
      customized: true,
      customizedLocales: ['en-US', 'zh-CN'],
      channels: ['email', 'in-app'],
    });
    // The missing body comes from the shared text, and only this locale's channels are reported.
    expect(await preview(email)).toMatchObject({
      edition: {
        revision: 3,
        defaults: shared,
        overrides: { title: 'Email {{name}}' },
        customizedChannels: ['email'],
      },
      content: { title: 'Email Alice', body: 'Shared body' },
    });
    expect(
      await preview({ ...key, previewChannelType: 'email' }),
    ).toMatchObject({
      channelType: 'email',
      edition: { revision: 1, overrides: shared },
      content: { title: 'Shared Alice' },
    });

    await app.send({
      to: { users: ['u'] },
      template: definition.id,
      data: { name: 'Bob' },
    });
    expect(
      Object.fromEntries(app.sent.map((row) => [row.channelType, row.title])),
    ).toEqual({ email: 'Email Bob', 'in-app': 'Shared Bob' });

    expect(
      await app.templates.reset({ ...email, expectedRevision: 0 }),
    ).toEqual({ status: 'conflict' });
    expect(
      await app.templates.reset({ ...email, expectedRevision: 3 }),
    ).toEqual({ status: 'saved', revision: 4 });
    expect(await preview(email)).toMatchObject({
      edition: { revision: 4, overrides: {}, customizedChannels: [] },
      content: { title: 'Shared Alice', body: 'Shared body' },
    });
    expect(await summary()).toEqual({
      customized: true,
      customizedLocales: ['en-US', 'zh-CN'],
      channels: ['in-app'],
    });
    await app.templates.reset({ ...key, expectedRevision: 1 });
    expect((await preview(email))?.content.title).toBe('en-US Alice');
  } finally {
    await app.close();
  }
});
it('requires list() of the store a channel override template uses', async () => {
  const app = createTestNotificationRuntime();
  const { get, save } = new MemoryNotificationTemplateStore();
  const template = { ...definition, channelOverrides: true };
  try {
    expect(() =>
      app.templates.register({ ...template, store: { get, save } }),
    ).toThrow(/requires a store with list\(\)/);
    app.useTemplateStore({ get, save });
    expect(() => app.templates.register(template)).toThrow(
      /requires a store with list\(\)/,
    );
    app.templates.register({
      ...template,
      store: new MemoryNotificationTemplateStore(),
    });
    app.templates.register({ ...definition, id: 'order.plain' });

    // Replacing the default store is checked against the templates that already use it.
    app.useTemplateStore(new MemoryNotificationTemplateStore());
    app.templates.register({ ...template, id: 'order.shared' });
    expect(() => app.useTemplateStore({ get, save })).toThrow(
      /"order.shared" requires a store with list\(\)/,
    );
    expect(await app.templates.templateSummary('order.shared')).toEqual({
      customized: false,
      customizedLocales: [],
      channels: [],
    });
  } finally {
    await app.close();
  }
});
it('names the missing template store when a channel override template is registered', () => {
  const app = new NotificationServiceFacade({
    container: new ServiceContainer(),
    executor: new InlineJobExecutor(),
    logger: createLogger({ level: 'silent' }),
  });
  expect(() =>
    app.templates.register({ ...definition, channelOverrides: true }),
  ).toThrow(
    expect.objectContaining({
      code: 'NOTIFICATION_STORE_REQUIRED',
      message: expect.stringMatching(/useTemplateStore\(\) before registering/),
    }),
  );
});
it('persists a dispatch when every user lacks an address and no key was supplied', async () => {
  const app = createTestNotificationRuntime({ preset: 'default' });
  try {
    app.templates.register(definition);
    const result = await app.send({
      template: definition.id,
      to: { users: ['absent@example.test'] },
    });
    expect(result.deliveries).toHaveLength(0);
    const page = await app.logs.listDispatches();
    expect(page.items).toHaveLength(1);
    expect(result.notificationId).toBe(page.items[0].log.id);
    const details = await app.logs.getDispatch(result.notificationId!);
    expect(details?.skippedSummary).toEqual({ no_recipient: 1 });
    expect(details?.skipped[0].userId).toBe('ab***@example.test');
  } finally {
    await app.close();
  }
});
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
    runtime.templates.register({
      ...definition,
      id: 'secret',
      deliveryMode: 'direct-only',
    });
    expect(
      (await runtime.manager.preferencesFor('u1')).kinds.map((k) => k.id),
    ).toEqual([definition.id]);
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
    expect(sink.mock.calls[0][0]).toMatchObject({
      mode: 'reliable',
      template: definition.id,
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
  expect(hasPlaceholder('Open {{ targetUrl }}', 'targetUrl')).toBe(true);
  expect(hasPlaceholder('Open {{targetUrls}}', 'targetUrl')).toBe(false);
});

it('replays a named template before rendering changed copy and rejects changed requests', async () => {
  const app = createTestNotificationRuntime({ preset: 'default' });
  const defaults = vi.fn(definition.defaults);
  app.templates.register({ ...definition, defaults });
  const input = {
    to: { channel: 'email', recipients: ['a@example.test'] },
    template: definition.id,
    data: { name: 'Alice' },
    idempotencyKey: 'named',
  };
  try {
    const first = await app.send(input);
    defaults.mockReturnValue({ title: 'New', body: 'Changed' });
    defaults.mockClear();
    expect(await app.send(input)).toMatchObject({
      notificationId: first.notificationId,
      deduplicated: true,
    });
    expect(defaults).not.toHaveBeenCalled();
    expect(app.sent).toHaveLength(1);
    for (const changed of [
      { data: { name: 'Bob' } },
      { to: { ...input.to, recipients: ['b@example.test'] } },
    ]) {
      await expect(app.send({ ...input, ...changed })).rejects.toMatchObject({
        code: 'IDEMPOTENCY_KEY_CONFLICT',
      });
    }
  } finally {
    await app.close();
  }
});
it('uses explicit channel families and reports available channels and templates', async () => {
  const fake = createFakeChannel({
    type: 'custom',
    users: { u: [{ id: 'u' }] },
  });
  class Chat extends fake.ChannelClass {
    static readonly messageType = 'im';
  }
  const app = createTestNotificationRuntime({
    channels: { chat: { type: 'custom' } },
    channelTypes: [Chat],
  });
  app.templates.register({ ...definition, channels: { im: 'on' } });
  try {
    await app.send({ to: { users: ['u'] }, template: definition.id });
    expect(fake.sent).toHaveLength(1);
    await expect(
      app.sendDirect({ to: { channel: 'im' }, message: {} }),
    ).rejects.toMatchObject({
      code: 'NOTIFICATION_CHANNEL_NOT_FOUND',
      message: expect.stringMatching(/to.channel.*chat.*custom.*im/),
    });
    await expect(
      app.sendDirect({ to: { channel: 'chat' }, template: 'missing' }),
    ).rejects.toMatchObject({
      code: 'NOTIFICATION_TEMPLATE_NOT_FOUND',
      message: expect.stringMatching(/ServiceProvider.boot.*order.created/),
    });
  } finally {
    await app.close();
  }
});
it('keeps store bindings replaceable after status reads and subscriptions until activation', async () => {
  const app = createTestNotificationRuntime({ preset: 'default' });
  const unsubscribe = app.onStatusChanged({ notificationId: 'a' }, () => {});
  await app.getNotification('a');
  const store = new MemoryNotificationDeliveryStore();
  app.useDeliveryStore(store);
  const prefs = new MemoryNotificationPreferenceStore();
  app.usePreferenceStore(prefs);
  app.useTemplateStore(new MemoryNotificationTemplateStore());
  try {
    await app.start();
    expect(app.manager.preferences).toBe(prefs);
    const result = await app.send({
      to: { channel: 'email' },
      message: { title: 'ok' },
    });
    expect(await store.getLog(result.notificationId!)).toBeDefined();
  } finally {
    unsubscribe();
    await app.close();
  }
});

it('propagates direct cancellation and logs only a safe failure for mixed results', async () => {
  const fake = createFakeChannel({ type: 'chat' });
  const controller = new AbortController();
  let calls = 0;
  class Chat extends fake.ChannelClass {
    override async send({
      signal,
    }: import('../src/index.js').ChannelSendInput) {
      if (++calls === 1) return { status: 'accepted' } as const;
      controller.abort();
      expect(signal.aborted).toBe(true);
      return {
        status: 'failed',
        disposition: 'never',
        error: {
          category: 'provider',
          message: '123456 owner@example.test https://reset.test',
        },
      } as const;
    }
  }
  const app = createTestNotificationRuntime({
    channels: { chat: { type: 'chat' } },
    channelTypes: [Chat],
  });
  const write = vi.fn();
  app.logs.addSink({ name: 'events', write });
  try {
    const result = await app.sendDirect({
      to: { channel: 'chat' },
      message: { recipients: [{}, {}] },
      signal: controller.signal,
    });
    expect(result.results.map((r) => r.status)).toEqual(['accepted', 'failed']);
    expect(write).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'direct',
        status: 'failed',
        error: expect.objectContaining({ category: 'provider' }),
      }),
    );
    expect(JSON.stringify(write.mock.calls)).not.toMatch(
      /123456|owner@example|reset\.test/u,
    );
  } finally {
    await app.close();
  }
});

it('drains pending dispatch lookups and writes before closing log sinks', async () => {
  const app = createTestNotificationRuntime({ preset: 'default' });
  class DelayedStore extends MemoryNotificationDeliveryStore {
    async getDispatchKind(id: string) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      return (await this.getLog(id))?.kind;
    }
  }
  app.useDeliveryStore(new DelayedStore());
  app.templates.register(definition);
  const events: unknown[] = [];
  app.logs.addSink({
    name: 'slow',
    async write(event) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      events.push(event);
    },
    close() {
      events.push('closed');
    },
  });
  try {
    await app.send({
      to: { channel: 'email', recipients: ['a@example.test'] },
      template: definition.id,
      data: { name: 'Alice' },
    });
  } finally {
    await app.close();
  }
  expect(events).toEqual([
    expect.objectContaining({
      mode: 'reliable',
      status: 'accepted',
      template: definition.id,
    }),
    'closed',
  ]);
});

it('reports the unknown submission error ahead of an earlier failure', async () => {
  const fake = createFakeChannel({ type: 'chat' });
  let calls = 0;
  class Chat extends fake.ChannelClass {
    override async send() {
      if (++calls === 1)
        return {
          status: 'failed',
          disposition: 'never',
          error: { category: 'recipient', message: 'private' },
        } as const;
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'private' },
      } as const;
    }
  }
  const app = createTestNotificationRuntime({
    channels: { chat: { type: 'chat' } },
    channelTypes: [Chat],
  });
  const write = vi.fn();
  app.logs.addSink({ name: 'events', write });
  try {
    await app.sendDirect({
      to: { channel: 'chat' },
      message: { recipients: [{}, {}] },
    });
    expect(write).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'direct',
        status: 'unknown',
        error: expect.objectContaining({ category: 'network' }),
      }),
    );
    expect(JSON.stringify(write.mock.calls)).not.toContain('private');
  } finally {
    await app.close();
  }
});

it('validates editable sample text, appends inherited links once and sends pre-rendered content without reads', async () => {
  const app = createTestNotificationRuntime({
    preset: 'default',
    users: { u: { email: 'u@example.test' } },
  });
  const store = new MemoryNotificationTemplateStore();
  app.useTemplateStore(store);
  const key = { template: definition.id, locale: 'en-US' };
  try {
    app.templates.register({
      ...definition,
      channelOverrides: true,
      variables: [
        ...definition.variables,
        { name: 'document.url', description: 'URL', appendedTo: ['email'] },
      ],
      sampleText: (_, text) => text,
      content: () => ({ title: 'Ready', body: 'Done' }),
    });
    for (const body of ['{{unknown}}', '   ']) {
      await expect(
        app.templates.save({ ...key, body, expectedRevision: 0 }),
      ).rejects.toThrow(NotificationTemplateInvalidError);
      await expect(
        app.templates.preview({ ...key, draft: { body } }),
      ).rejects.toThrow(NotificationTemplateInvalidError);
    }
    const email = { ...key, channelType: 'email' };
    const linked = 'Text\n\n{{document.url}}';
    await app.templates.save({ ...key, body: 'Text', expectedRevision: 0 });
    expect((await app.templates.preview(email))?.edition?.defaults.body).toBe(
      linked,
    );
    await app.templates.save({ ...key, body: linked, expectedRevision: 1 });
    expect((await app.templates.preview(email))?.edition?.defaults.body).toBe(
      linked,
    );
    await app.templates.save({
      ...key,
      body: '',
      title: null,
      expectedRevision: 2,
    });
    expect(await app.templates.listOverrides([key.template])).toEqual([]);
    const get = vi.spyOn(store, 'get');
    await app.templates.render({ ...key, channelType: 'disabled' });
    await app.send({ template: key.template, to: { users: ['u'] }, data: {} });
    expect(get).not.toHaveBeenCalled();
    expect(app.sent[0]?.title).toBe('Ready');
  } finally {
    await app.close();
  }
});
it('batches ordinary templates and tolerates a custom store without enumeration', async () => {
  const app = createTestNotificationRuntime();
  const store = new MemoryNotificationTemplateStore();
  app.useTemplateStore(store);
  try {
    for (const id of ['one', 'two']) {
      app.templates.register({ ...definition, id });
      await app.templates.save({
        template: id,
        locale: 'en-US',
        title: id,
        expectedRevision: 0,
        updatedBy: 'editor',
      });
    }
    const list = vi.spyOn(store, 'listMany');
    expect(await app.templates.listOverrides(['one', 'two'])).toHaveLength(2);
    expect(list).toHaveBeenCalledTimes(1);
    expect(
      (await app.templates.preview({ template: 'one', locale: 'en-US' }))
        ?.edition,
    ).toMatchObject({ customizedLocales: ['en-US'], updatedById: 'editor' });
    app.templates.register({
      ...definition,
      store: { get: store.get.bind(store), save: store.save.bind(store) },
    });
    expect(await app.templates.templateSummary(definition.id)).toBeUndefined();
    expect(
      (
        await app.templates.preview({
          template: definition.id,
          locale: 'en-US',
        })
      )?.edition?.customizedLocales,
    ).toBeUndefined();
  } finally {
    await app.close();
  }
});
