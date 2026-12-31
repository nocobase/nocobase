import type { DatabaseManager } from '@nocobase/db';
import { createLogger } from '@nocobase/logging';
import { describe, expect, it, vi } from 'vitest';

import type {
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendInput,
  NotificationContent,
} from '@nocobase/notification';
import {
  createNotificationManager,
  NotificationKindNotFoundError,
  NotificationPreferenceError,
} from '@nocobase/notification';
import type {
  NotificationPreferenceRecord,
  NotificationPreferenceStore,
} from '@nocobase/notification';
import { createNotificationRegistry } from '../server/registry.js';
import { DatabaseNotificationDeliveryStore } from '@nocobase/notification';
import {
  NotificationTemplateRegistry,
  type NotificationChannelPolicy,
  type NotificationKindDefinition,
} from '../server/templates.js';
import { notificationLocaleResolverToken as notificationUserLocalesToken } from '@nocobase/notification';
import { ServiceContainer } from '@nocobase/service-provider';
import type { ProviderSendResult } from '@nocobase/notification';
import { createNotificationTestDatabase } from './helpers/database.js';
import { FakeNotificationStore } from './helpers/fake-notification-store.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';

/** Addresses the fake email channel knows; `bob` has none. */
const ADDRESSES: Readonly<Record<string, string>> = {
  alice: 'alice@example.com',
  carol: 'carol@example.com',
};

class MemoryPreferenceStore implements NotificationPreferenceStore {
  readonly records: NotificationPreferenceRecord[] = [];
  readonly listForKind = vi.fn(
    async (kind: string, userIds: readonly string[]) =>
      this.records.filter(
        (record) => record.kind === kind && userIds.includes(record.userId),
      ),
  );
  async listForUser(userId: string) {
    return this.records.filter((record) => record.userId === userId);
  }
  async save(
    userId: string,
    items: readonly Omit<NotificationPreferenceRecord, 'userId'>[],
  ) {
    for (const item of items) {
      const index = this.records.findIndex(
        (record) =>
          record.userId === userId &&
          record.kind === item.kind &&
          record.channelType === item.channelType,
      );
      if (index >= 0) this.records.splice(index, 1);
      this.records.push({ userId, ...item });
    }
  }
}

function harness(
  options: {
    readonly emailOnly?: boolean;
    readonly content?: NotificationKindDefinition['content'];
    readonly senderManaged?: boolean;
    readonly policies?: Record<string, NotificationChannelPolicy>;
    readonly database?: DatabaseManager;
    readonly initializeInbox?: () => Promise<void>;
    /** Each person's chosen language. */
    readonly locales?: Readonly<Record<string, string>>;
    /** Each person's push devices. */
    readonly devices?: Readonly<Record<string, readonly string[]>>;
  } = {},
) {
  const sent = vi.fn(
    async (_type: string, _message: object): Promise<ProviderSendResult> => ({
      status: 'accepted',
    }),
  );
  const composed: { type: string; content: NotificationContent }[] = [];
  const registry = createNotificationRegistry();
  const reach = (
    type: string,
    find: (userId: string) => object | readonly object[] | undefined,
    recipientKey?: (recipient: object) => string,
  ) => {
    class UserChannel implements ChannelInstance {
      static readonly type = type;
      readonly recipientKey = recipientKey;
      async initialize() {
        if (type === 'in-app') await options.initializeInbox?.();
      }
      validateMessage(value: unknown) {
        const message = value as { to: object[]; title: string };
        return { message, recipients: message.to };
      }
      async prepare({ recipient, message }: ChannelPreparationInput) {
        return { ...message, recipient };
      }
      send({ message }: ChannelSendInput): Promise<ProviderSendResult> {
        return sent(type, message);
      }
      async resolveUsers(userIds: readonly string[]) {
        return new Map(
          userIds.flatMap((userId) => {
            const recipient = find(userId);
            const found = Array.isArray(recipient)
              ? (recipient as readonly object[])
              : recipient
                ? [recipient as object]
                : [];
            return found.length ? [[userId, found] as const] : [];
          }),
        );
      }
      compose(content: NotificationContent, recipients: readonly object[]) {
        composed.push({ type, content });
        return { to: recipients, title: content.title };
      }
    }
    registry.registerChannelType(UserChannel);
  };
  reach('in-app', (userId) => ({ userId }));
  reach('email', (userId) =>
    ADDRESSES[userId] ? { address: ADDRESSES[userId] } : undefined,
  );
  reach(
    'web-push',
    (userId) =>
      options.devices?.[userId]?.map((id) => ({ id, userId })) ?? undefined,
    (recipient) => (recipient as { id: string }).id,
  );
  const kinds = new NotificationTemplateRegistry();
  const policies: Record<string, NotificationChannelPolicy> =
    options.policies ??
    (options.emailOnly
      ? { email: 'on' }
      : { 'in-app': 'required', email: 'on', 'web-push': 'off' });
  kinds.register({
    id: 'approval.requested',
    contributor: '@example/approvals',
    category: 'Approvals',
    name: 'Approval requested',
    trigger: 'Someone asks for approval',
    recipients: 'Approvers',
    businessRule: 'Every request',
    locales: ['en-US', 'zh-CN'],
    languagePolicy: 'The application language',
    variables: [{ name: 'title', description: 'Request title' }],
    ...(options.senderManaged
      ? {
          channelSelection: 'sender' as const,
          channels: ['in-app', 'email', 'web-push'],
        }
      : { channels: policies }),
    content:
      options.content ??
      (({ locale, data }) => ({
        title: `${locale}: ${String(data.title)}`,
        body: 'Please review.',
      })),
    sample: { title: 'Sample' },
  });
  const preferences = new MemoryPreferenceStore();
  const store = options.database
    ? new DatabaseNotificationDeliveryStore(options.database)
    : new FakeNotificationStore();
  const channels = {
    inbox: { type: 'in-app', enabled: true },
    mail: { type: 'email', enabled: true },
    push: { type: 'web-push' },
  };
  const manager = createNotificationManager({
    database: options.database ?? ({} as DatabaseManager),
    executor: new InlineJobExecutor(),
    store,
    registry,
    kinds,
    preferences,
    publicOrigin: 'https://tasks.example.test',
    publicBasePath: '/main',
    defaultLocale: () => 'zh-CN',
    ...(options.locales
      ? {
          container: (() => {
            const container = new ServiceContainer();
            const locales = options.locales;
            container.instance(notificationUserLocalesToken, {
              resolve: vi.fn(
                async (userIds: readonly string[]) =>
                  new Map(
                    userIds.flatMap((userId) =>
                      locales[userId] ? [[userId, locales[userId]]] : [],
                    ),
                  ),
              ),
            });
            return container;
          })(),
        }
      : {}),
    logger: createLogger({ level: 'silent' }),
    config: { channels },
  });
  return { manager, sent, composed, preferences, store, channels };
}

describe('notify()', () => {
  it('renders each channel and language once and stores all deliveries under one notification', async () => {
    const database = await createNotificationTestDatabase();
    const content = vi.fn(
      ({
        locale,
        channelType,
        targetUrl,
      }: {
        locale: string;
        channelType?: string;
        targetUrl?: string;
      }) => ({
        title: locale,
        body: channelType === 'email' ? `Review ${targetUrl} today.` : 'Review',
        ...(channelType === 'email' && {
          html: '<p>Review</p>',
        }),
      }),
    );
    const h = harness({
      database: database.database,
      content,
      locales: { bob: 'en-US' },
      policies: { 'in-app': 'required', email: 'on', 'web-push': 'on' },
      devices: { alice: ['phone'] },
    });
    try {
      const target = { type: 'route', path: '/requests/42' } as const;
      const result = await h.manager.notify('approval.requested', {
        to: ['alice', 'bob', 'carol'],
        target,
      });
      expect(content).toHaveBeenCalledTimes(4);
      for (const [context] of content.mock.calls)
        expect(context.targetUrl).toBe(
          'https://tasks.example.test/main/requests/42',
        );
      expect(h.composed).toMatchObject([
        { type: 'in-app', content: { title: 'zh-CN', body: 'Review', target } },
        { type: 'in-app', content: { title: 'en-US', body: 'Review', target } },
        {
          type: 'email',
          content: {
            title: 'zh-CN',
            body: 'Review https://tasks.example.test/main/requests/42 today.',
            html: '<p>Review</p>',
            target,
          },
        },
        {
          type: 'web-push',
          content: { title: 'zh-CN', body: 'Review', target },
        },
      ]);
      expect(await h.store.listLogs()).toHaveLength(1);
      expect(
        await h.store.listDeliveries(result.send!.notificationId),
      ).toHaveLength(6);
    } finally {
      await h.manager.close();
      await database.destroy();
    }
  });

  it('sends each person on the channels the kind and their preferences select, as one send', async () => {
    const h = harness();
    try {
      const result = await h.manager.notify('approval.requested', {
        to: ['alice', 'bob', 'alice'],
        data: { title: 'Budget' },
        target: { type: 'url', url: '/approvals/1' } as never,
        idempotencyKey: 'approval-1',
      });

      expect(result.send?.deliveries.map((d) => d.channelName).sort()).toEqual([
        'inbox',
        'inbox',
        'mail',
      ]);
      expect(result.skipped).toEqual(
        expect.arrayContaining([
          { userId: 'bob', channelType: 'email', reason: 'no_recipient' },
          { userId: 'alice', channelType: 'web-push', reason: 'preference' },
          { userId: 'bob', channelType: 'web-push', reason: 'preference' },
        ]),
      );
      // Nobody chose a language: rendered in the application's default, with the kind and its category.
      expect(h.composed[0]?.content).toMatchObject({
        kind: 'approval.requested',
        category: 'approvals',
        title: 'zh-CN: Budget',
        source: { type: '@example/approvals' },
      });
      const log = await h.store.getLog(result.send!.notificationId);
      expect(log?.kind).toBe('approval.requested');
      expect(
        (await h.store.listDeliveries(result.send!.notificationId))
          .map((delivery) => delivery.recipientKey)
          .sort(),
      ).toEqual(['alice', 'alice@example.com', 'bob']);
      // Preferences are read once for every recipient.
      expect(h.preferences.listForKind).toHaveBeenCalledTimes(1);
    } finally {
      await h.manager.close();
    }
  });

  it('rejects per-event channel selection for a kind with personal preferences', async ({
    onTestFinished,
  }) => {
    const h = harness();
    onTestFinished(() => h.manager.close());
    for (const channelTypes of [[], ['email']]) {
      await expect(
        h.manager.notify('approval.requested', { to: ['alice'], channelTypes }),
      ).rejects.toThrow('Only a sender-managed');
    }
  });

  it('records a source label and route path, and refuses an outside link or an empty label', async ({
    onTestFinished,
  }) => {
    const h = harness();
    onTestFinished(() => h.manager.close());
    const result = await h.manager.notify('approval.requested', {
      to: ['alice'],
      source: {
        type: 'purchaseOrder',
        referenceId: 'order-5',
        label: 'PO-000005',
        path: '/orders/order-5',
      },
    });
    expect(await h.store.getLog(result.send!.notificationId)).toMatchObject({
      sourceType: 'purchaseOrder',
      sourceReferenceId: 'order-5',
      sourceLabel: 'PO-000005',
      sourcePath: '/orders/order-5',
    });
    for (const [source, message] of [
      [{ label: '   ' }, 'source label'],
      [{ label: 'x'.repeat(192) }, 'source label'],
      [{ path: 'https://example.com/orders/1' }, 'source path'],
      [{ path: '//example.com/orders/1' }, 'source path'],
      [{ path: 'orders/1' }, 'source path'],
    ] as const)
      await expect(
        h.manager.notify('approval.requested', {
          to: ['alice'],
          source: { type: 'purchaseOrder', ...source },
        }),
      ).rejects.toThrow(message);
  });

  it('delivers exactly the sender selection when every channel is available', async ({
    onTestFinished,
  }) => {
    const h = harness({ senderManaged: true, devices: { alice: ['mobile'] } });
    onTestFinished(() => h.manager.close());
    for (const [channelTypes, names] of [
      [['email'], ['mail']],
      [
        ['in-app', 'email', 'web-push'],
        ['inbox', 'mail', 'push'],
      ],
    ] as const) {
      const result = await h.manager.notify('approval.requested', {
        to: ['alice'],
        channelTypes,
      });
      expect(
        result.send?.deliveries.map((delivery) => delivery.channelName).sort(),
      ).toEqual(names);
      expect(result.skipped).toEqual([]);
    }
  });

  it('delivers a sender-managed kind without consulting or offering personal subscriptions', async ({
    onTestFinished,
  }) => {
    const h = harness({
      senderManaged: true,
      initializeInbox: async () => {
        throw new Error('Inbox offline');
      },
    });
    onTestFinished(() => h.manager.close());
    const kind = 'approval.requested';
    await h.preferences.save('alice', [
      { kind, channelType: 'email', enabled: false },
    ]);
    expect(await h.manager.preferencesFor('alice')).toMatchObject({
      kinds: [],
      categories: [{ categoryKey: 'approvals', category: 'Approvals' }],
    });
    await expect(
      h.manager.savePreferences('alice', [
        { kind, channelType: 'email', enabled: false },
      ]),
    ).rejects.toBeInstanceOf(NotificationPreferenceError);
    const send = (channelTypes: string[], idempotencyKey?: string) =>
      h.manager.notify(kind, { to: ['alice'], channelTypes, idempotencyKey });
    await expect(h.manager.notify(kind, { to: ['alice'] })).rejects.toThrow(
      'requires channelTypes',
    );
    await expect(send(['sms'])).rejects.toThrow('channelTypes');
    expect((await send([], 'none')).send).toBeUndefined();
    expect((await send([], 'none')).send).toBeUndefined();
    await expect(send(['email'], 'none')).rejects.toMatchObject({
      code: 'IDEMPOTENCY_KEY_CONFLICT',
    });
    await send(['email', 'web-push'], 'subset');
    expect(
      (await send(['web-push', 'email', 'email'], 'subset')).send?.deduplicated,
    ).toBe(true);
    const result = await h.manager.notify(kind, {
      to: ['alice'],
      channelTypes: ['email'],
    });
    expect(result.send?.deliveries.map((d) => d.channelName)).toEqual(['mail']);
    const both = await h.manager.notify(kind, {
      to: ['alice'],
      channelTypes: ['in-app', 'email', 'web-push'],
    });
    expect(both.send?.deliveries.map((d) => d.channelName)).toEqual(['mail']);
    expect(both.skipped).toContainEqual({
      userId: 'alice',
      channelType: 'in-app',
      reason: 'no_channel',
    });
    expect(h.preferences.listForKind).not.toHaveBeenCalled();
  });

  it('fails when any required channel type is unavailable, even with another one reachable', async () => {
    const h = harness({
      policies: { 'in-app': 'required', email: 'required' },
    });
    try {
      h.channels.mail.enabled = false;

      await expect(
        h.manager.notify('approval.requested', { to: ['alice'] }),
      ).rejects.toMatchObject({ code: 'NOTIFICATION_TRANSPORT_UNAVAILABLE' });
      expect(h.sent).not.toHaveBeenCalled();
    } finally {
      await h.manager.close();
    }
  });

  it('saves a repeated preference once, with its last choice', async () => {
    const h = harness();
    try {
      const save = vi.spyOn(h.preferences, 'save');
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'email', enabled: true },
        { kind: 'approval.requested', channelType: 'email', enabled: false },
      ]);

      expect(save).toHaveBeenCalledWith('alice', [
        { kind: 'approval.requested', channelType: 'email', enabled: false },
      ]);
    } finally {
      await h.manager.close();
    }
  });

  it('lets a recipient disable an explicitly adjustable inbox', async () => {
    const h = harness({ policies: { 'in-app': 'on' } });
    try {
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'in-app', enabled: false },
      ]);
      expect(
        (await h.manager.notify('approval.requested', { to: ['alice'] }))
          .skipped,
      ).toEqual([
        { userId: 'alice', channelType: 'in-app', reason: 'preference' },
      ]);
    } finally {
      await h.manager.close();
    }
  });
  it('honours a turned-off adjustable channel and never drops a required one', async () => {
    const h = harness();
    try {
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'email', enabled: false },
      ]);
      await expect(
        h.manager.savePreferences('alice', [
          { kind: 'approval.requested', channelType: 'in-app', enabled: false },
        ]),
      ).rejects.toMatchObject({
        code: 'NOTIFICATION_PREFERENCE_REQUIRED',
        index: 0,
      });
      await expect(
        h.manager.savePreferences('alice', [
          { kind: 'approval.requested', channelType: 'sms', enabled: true },
        ]),
      ).rejects.toBeInstanceOf(NotificationPreferenceError);

      const result = await h.manager.notify('approval.requested', {
        to: ['alice'],
      });

      expect(result.send?.deliveries.map((d) => d.channelName)).toEqual([
        'inbox',
      ]);
      expect(result.skipped).toContainEqual({
        userId: 'alice',
        channelType: 'email',
        reason: 'preference',
      });
    } finally {
      await h.manager.close();
    }
  });

  it.each([
    { outage: 'disabled', userId: 'bob', expectedTypes: ['in-app'] },
    {
      outage: 'startup failure',
      userId: 'alice',
      expectedTypes: ['email', 'in-app'],
    },
  ])(
    'retries the required inbox under the same key after $outage',
    async ({ outage, userId, expectedTypes }) => {
      const database = await createNotificationTestDatabase();
      const initializeInbox = vi.fn(async () => {});
      if (outage === 'startup failure')
        initializeInbox.mockRejectedValueOnce(
          new Error('Inbox startup failed.'),
        );
      const h = harness({ database: database.database, initializeInbox });
      try {
        h.channels.inbox.enabled = outage !== 'disabled';
        const kind = 'approval.requested';
        const input = {
          to: [userId],
          idempotencyKey: 'retry-inbox',
          data: { title: 'Budget' },
        };
        await expect(h.manager.notify(kind, input)).rejects.toMatchObject({
          code: 'NOTIFICATION_TRANSPORT_UNAVAILABLE',
        });
        await expect(
          h.store.getLogByIdempotencyKey(input.idempotencyKey),
        ).resolves.toBeUndefined();
        expect(h.sent).not.toHaveBeenCalled();

        h.channels.inbox.enabled = true;
        const first = await h.manager.notify(kind, input);
        expect(first.send?.deduplicated).toBe(false);
        expect(
          first.send?.deliveries.map(({ channelType }) => channelType).sort(),
        ).toEqual(expectedTypes);
        await expect(h.manager.notify(kind, input)).resolves.toMatchObject({
          send: {
            notificationId: first.send!.notificationId,
            deduplicated: true,
          },
        });
        await expect(
          h.manager.notify(kind, { ...input, data: { title: 'Travel' } }),
        ).rejects.toMatchObject({
          code: 'IDEMPOTENCY_KEY_CONFLICT',
        });
        expect(h.sent.mock.calls.map(([type]) => type).sort()).toEqual(
          expectedTypes,
        );
        expect(h.sent).toHaveBeenCalledWith(
          'in-app',
          expect.objectContaining({ recipient: { userId } }),
        );
      } finally {
        await h.manager.close();
        await database.destroy();
      }
    },
  );

  it('still records an unavailable optional channel as skipped and replays that result', async () => {
    const h = harness({ emailOnly: true });
    try {
      h.channels.mail.enabled = false;
      const kind = 'approval.requested';
      const input = { to: ['alice'], idempotencyKey: 'optional-offline' };
      const first = await h.manager.notify(kind, input);
      expect(first).toEqual({
        kind,
        skipped: [
          { userId: 'alice', channelType: 'email', reason: 'no_channel' },
        ],
      });
      h.channels.mail.enabled = true;
      await expect(h.manager.notify(kind, input)).resolves.toEqual(first);
      expect(h.sent).not.toHaveBeenCalled();
    } finally {
      await h.manager.close();
    }
  });

  it('replays a skipped decision after preferences change and reserves its idempotency key', async () => {
    const h = harness({ emailOnly: true });
    try {
      const preference = { kind: 'approval.requested', channelType: 'email' };
      const input = { to: ['alice'], idempotencyKey: 'skipped-event' };
      await h.manager.savePreferences('alice', [
        { ...preference, enabled: false },
      ]);
      const first = await h.manager.notify(preference.kind, input);
      expect(first.send).toBeUndefined();
      expect(first.skipped).toEqual([
        { userId: 'alice', channelType: 'email', reason: 'preference' },
      ]);
      await h.manager.savePreferences('alice', [
        { ...preference, enabled: true },
      ]);
      await expect(h.manager.notify(preference.kind, input)).resolves.toEqual(
        first,
      );
      await expect(
        h.manager.notify(preference.kind, { ...input, to: ['carol'] }),
      ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
      expect(h.sent).not.toHaveBeenCalled();
    } finally {
      await h.manager.close();
    }
  });

  it('returns the first send for a repeated idempotency key', async () => {
    const h = harness();
    try {
      const first = await h.manager.notify('approval.requested', {
        to: ['carol'],
        idempotencyKey: 'approval-2',
      });
      const second = await h.manager.notify('approval.requested', {
        to: ['carol'],
        idempotencyKey: 'approval-2',
      });
      expect(second.skipped).toEqual(first.skipped);
      expect(second.send).toMatchObject({
        notificationId: first.send!.notificationId,
        deduplicated: true,
      });
      expect(h.sent).toHaveBeenCalledTimes(2);
    } finally {
      await h.manager.close();
    }
  });

  it('replays the first send when only preferences changed, and refuses another request under the same key', async () => {
    const h = harness();
    try {
      const first = await h.manager.notify('approval.requested', {
        to: ['alice'],
        data: { title: 'Budget' },
        idempotencyKey: 'approval-3',
      });
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'email', enabled: false },
      ]);
      const repeat = await h.manager.notify('approval.requested', {
        to: ['alice'],
        data: { title: 'Budget' },
        idempotencyKey: 'approval-3',
      });
      expect(repeat.send).toMatchObject({
        notificationId: first.send!.notificationId,
        deduplicated: true,
      });
      expect(repeat.send?.deliveries).toHaveLength(2);

      // Another person, other data, or a direct send() under the same key is a different request.
      for (const input of [
        { to: ['carol'], data: { title: 'Budget' } },
        { to: ['alice'], data: { title: 'Travel' } },
      ])
        await expect(
          h.manager.notify('approval.requested', {
            ...input,
            idempotencyKey: 'approval-3',
          }),
        ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
      await expect(
        h.manager.send({
          idempotencyKey: 'approval-3',
          messages: {
            inbox: { to: [{ userId: 'alice' }], title: 'zh-CN: Budget' },
          },
        } as never),
      ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
      // A send() key is not taken over by notify() either.
      await h.manager.send({
        idempotencyKey: 'direct-1',
        messages: { inbox: { to: [{ userId: 'alice' }], title: 'Hello' } },
      } as never);
      await expect(
        h.manager.notify('approval.requested', {
          to: ['alice'],
          idempotencyKey: 'direct-1',
        }),
      ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
    } finally {
      await h.manager.close();
    }
  });

  it('treats a rescheduled date as a new request under the same key', async () => {
    const h = harness();
    try {
      await h.manager.notify('approval.requested', {
        to: ['alice'],
        data: { title: 'Budget', due: new Date('2026-11-22T09:00:00.000Z') },
        idempotencyKey: 'reminder-1',
      });
      await expect(
        h.manager.notify('approval.requested', {
          to: ['alice'],
          data: { title: 'Budget', due: new Date('2026-11-22T09:00:00.000Z') },
          idempotencyKey: 'reminder-1',
        }),
      ).resolves.toMatchObject({ send: { deduplicated: true } });
      await expect(
        h.manager.notify('approval.requested', {
          to: ['alice'],
          data: { title: 'Budget', due: new Date('2026-11-23T09:00:00.000Z') },
          idempotencyKey: 'reminder-1',
        }),
      ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });
    } finally {
      await h.manager.close();
    }
  });

  it('writes to each person in their own language, as one send that a repeat returns whole', async () => {
    const h = harness({ locales: { alice: 'en-US', carol: 'fr-FR' } });
    try {
      const result = await h.manager.notify('approval.requested', {
        to: ['alice', 'bob', 'carol'],
        data: { title: 'Budget' },
        idempotencyKey: 'approval-4',
      });
      const deliveries = await h.store.listDeliveries(
        result.send!.notificationId,
      );
      expect(
        deliveries.every((d) => Object.keys(d.messageSnapshot).length === 0),
      ).toBe(true);
      const titles = Object.fromEntries(
        h.sent.mock.calls.map(([, message]) => {
          const { recipient, title } = message as {
            recipient: { address?: string; userId?: string };
            title: string;
          };
          return [recipient.address ?? recipient.userId, title];
        }),
      );
      // alice chose English; bob chose nothing and carol a language the kind lacks: the application default.
      expect(titles).toEqual({
        alice: 'en-US: Budget',
        'alice@example.com': 'en-US: Budget',
        bob: 'zh-CN: Budget',
        carol: 'zh-CN: Budget',
        'carol@example.com': 'zh-CN: Budget',
      });

      const repeat = await h.manager.notify('approval.requested', {
        to: ['carol', 'alice', 'bob'],
        data: { title: 'Budget' },
        idempotencyKey: 'approval-4',
      });
      expect(repeat.send?.notificationId).toBe(result.send!.notificationId);
      expect(repeat.send?.deliveries).toHaveLength(5);
    } finally {
      await h.manager.close();
    }
  });

  it('files each push under its device, so a filter by device finds every delivery', async () => {
    const h = harness({ devices: { alice: ['phone', 'laptop'] } });
    try {
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'web-push', enabled: true },
      ]);
      const result = await h.manager.notify('approval.requested', {
        to: ['alice'],
      });
      const push = (await h.store.listDeliveries(result.send!.notificationId))
        .filter((delivery) => delivery.channelName === 'push')
        .map((delivery) => delivery.recipientKey)
        .sort();
      expect(push).toEqual(['laptop', 'phone']);
    } finally {
      await h.manager.close();
    }
  });

  it('refuses an unknown kind and lists preferences with defaults', async () => {
    const h = harness();
    try {
      await expect(
        h.manager.notify('missing.kind', { to: ['alice'] }),
      ).rejects.toBeInstanceOf(NotificationKindNotFoundError);
      await h.manager.savePreferences('alice', [
        { kind: 'approval.requested', channelType: 'web-push', enabled: true },
      ]);
      await expect(h.manager.preferencesFor('alice')).resolves.toEqual({
        channelTypes: ['in-app', 'email', 'web-push'],
        categories: [{ categoryKey: 'approvals', category: 'Approvals' }],
        kinds: [
          expect.objectContaining({
            id: 'approval.requested',
            categoryKey: 'approvals',
            channels: [
              {
                type: 'in-app',
                policy: 'required',
                adjustable: false,
                enabled: true,
              },
              { type: 'email', policy: 'on', adjustable: true, enabled: true },
              {
                type: 'web-push',
                policy: 'off',
                adjustable: true,
                enabled: true,
              },
            ],
          }),
        ],
      });
    } finally {
      await h.manager.close();
    }
  });
});
