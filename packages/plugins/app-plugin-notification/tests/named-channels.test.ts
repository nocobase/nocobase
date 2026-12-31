import type { DatabaseManager } from '@nocobase/db';
import { createLogger } from '@nocobase/logging';
import { expect, it, vi } from 'vitest';
import type {
  ChannelConfig,
  ChannelContext,
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendInput,
} from '@nocobase/notification';
import { createNotificationManager } from '@nocobase/notification';
import { createNotificationRegistry } from '../server/registry.js';
import type {
  NotificationConfigInput,
  ProviderSendResult,
} from '@nocobase/notification';
import { FakeNotificationStore } from './helpers/fake-notification-store.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';

function harness(
  config: NotificationConfigInput,
  store = new FakeNotificationStore(),
  options: { readonly reconcileBatchSize?: number } = {},
) {
  const executor = new InlineJobExecutor();
  const sent = vi.fn(
    async (
      _provider: string,
      _config: object,
      _message: object,
    ): Promise<ProviderSendResult> => ({ status: 'accepted' }),
  );
  const registry = createNotificationRegistry();
  for (const type of ['fake', 'replacement']) {
    class FakeChannel implements ChannelInstance {
      static readonly type = type;
      constructor(
        _context: ChannelContext,
        private readonly config: ChannelConfig,
      ) {}
      validateMessage(value: unknown) {
        const message = value as {
          to: string | readonly string[];
          text: string;
        };
        const recipients =
          typeof message?.to === 'string' ? [message.to] : message?.to;
        if (
          !Array.isArray(recipients) ||
          !recipients.length ||
          recipients.some(
            (to: unknown) => typeof to !== 'string' || !to.includes('@'),
          ) ||
          typeof message.text !== 'string'
        )
          throw new Error('Invalid message');
        return {
          message,
          recipients: recipients.map((address: string) => ({ address })),
        };
      }
      async prepare({
        recipient,
        message,
      }: ChannelPreparationInput): Promise<object> {
        return { ...message, ...recipient };
      }
      send({ message }: ChannelSendInput): Promise<ProviderSendResult> {
        return sent(type, this.config, message);
      }
    }
    registry.registerChannelType(FakeChannel);
  }
  const manager = createNotificationManager({
    database: {} as DatabaseManager,
    executor,
    store,
    registry,
    logger: createLogger({ level: 'silent' }),
    config,
    ...options,
  });
  return {
    manager,
    executor,
    registry,
    sent,
    store,
    async close() {
      await manager.close();
    },
  };
}

it('isolates Channel configurations and sends each native address independently', async () => {
  const config = {
    channels: {
      system: { type: 'fake', from: 'system@example.com' },
      marketing: { type: 'fake', from: 'marketing@example.com' },
    },
  };
  const h = harness(config);
  try {
    const result = await h.manager.send({
      idempotencyKey: 'fanout',
      messages: {
        system: { to: ['a@example.com', 'b@example.com'], text: 'system' },
        marketing: { to: 'a@example.com', text: 'offer' },
      },
    });
    expect(result.deliveries).toHaveLength(3);
    expect(
      h.sent.mock.calls.map(([, cfg, message]) => ({ cfg, message })),
    ).toEqual([
      {
        cfg: config.channels.system,
        message: {
          to: ['a@example.com', 'b@example.com'],
          text: 'system',
          address: 'a@example.com',
        },
      },
      {
        cfg: config.channels.system,
        message: {
          to: ['a@example.com', 'b@example.com'],
          text: 'system',
          address: 'b@example.com',
        },
      },
      {
        cfg: config.channels.marketing,
        message: {
          to: 'a@example.com',
          text: 'offer',
          address: 'a@example.com',
        },
      },
    ]);
    expect(
      result.deliveries.every((delivery) => !('name' in delivery.provider)),
    ).toBe(true);
  } finally {
    await h.close();
  }
});

it.each(['missing', 'disabled', 'invalid'])(
  'rejects the entire request before storage or delivery: %s',
  async (kind) => {
    const h = harness({
      channels: {
        good: { provider: 'fake' },
        disabled: { provider: 'fake', enabled: false },
        invalid: { provider: 'fake' },
      },
    });
    const create = vi.spyOn(h.store, 'create');
    try {
      const messages = {
        good: { to: 'a@example.com', text: 'valid' },
        [kind]: {
          to: kind === 'invalid' ? [] : 'b@example.com',
          text: 'other',
        },
      };
      await expect(
        h.manager.send({ idempotencyKey: kind, messages }),
      ).rejects.toThrow();
      expect(create).not.toHaveBeenCalled();
      expect(h.sent).not.toHaveBeenCalled();
    } finally {
      await h.close();
    }
  },
);

it('continues other deliveries after an actual provider failure', async () => {
  const h = harness({
    channels: { first: { provider: 'fake' }, second: { provider: 'fake' } },
  });
  h.sent.mockResolvedValueOnce({
    status: 'failed',
    disposition: 'never',
    error: { message: 'rejected' },
  });
  try {
    const result = await h.manager.send({
      idempotencyKey: 'partial',
      messages: {
        first: { to: 'a@example.com', text: 'one' },
        second: { to: 'b@example.com', text: 'two' },
      },
    });
    expect(result.deliveries.map((delivery) => delivery.status)).toEqual([
      'failed',
      'accepted',
    ]);
  } finally {
    await h.close();
  }
});

it.each(['removed', 'disabled', 'changed'])(
  'rejects manual retry when original Channel is %s',
  async (kind) => {
    const first = harness({ channels: { original: { provider: 'fake' } } });
    first.sent.mockResolvedValue({
      status: 'failed',
      disposition: 'never',
      error: { message: 'rejected' },
    });
    const result = await first.manager.send({
      idempotencyKey: kind,
      messages: { original: { to: 'a@example.com', text: 'hello' } },
    });
    await first.close();
    const config: NotificationConfigInput = {
      channels:
        kind === 'removed'
          ? { other: { provider: 'fake' } }
          : {
              original: {
                provider: kind === 'changed' ? 'replacement' : 'fake',
                enabled: kind !== 'disabled',
              },
            },
    };
    const current = harness(config, first.store);
    try {
      expect(
        (await current.manager.getNotification(result.notificationId))
          ?.deliveries[0].status,
      ).toBe('failed');
      await expect(
        current.manager.retryDelivery({
          deliveryId: result.deliveries[0].id,
          reason: 'retry',
        }),
      ).rejects.toThrow();
      expect(current.sent).not.toHaveBeenCalled();
    } finally {
      await current.close();
    }
  },
);

it.each(['', ' padded', 'padded ', 'x'.repeat(101)])(
  'rejects invalid Channel name %j',
  (name) => {
    const registry = createNotificationRegistry();
    expect(() =>
      registry.validate({
        channels: { [name]: { provider: 'fake', enabled: false } },
      }),
    ).toThrow('Channel names');
  },
);

it('allows disabled Channels whose Provider is not registered', () => {
  const registry = createNotificationRegistry();
  expect(() =>
    registry.validate({
      channels: { disabled: { provider: 'missing', enabled: false } },
    }),
  ).not.toThrow();
});

it.each([
  {
    name: 'missing Provider',
    config: { channels: { email: {} } } as unknown as NotificationConfigInput,
    message: 'Invalid Notification Channel "email": Channel type is required',
  },
  {
    name: 'unregistered Provider',
    config: { channels: { email: { provider: 'smtp' } } },
    message: 'Notification Channel "email" Provider "smtp" is not registered.',
  },
])(
  'reports the Channel for startup with a $name',
  async ({ config, message }) => {
    const h = harness(config);
    try {
      await expect(h.manager.start()).rejects.toThrow(message);
    } finally {
      await h.close();
    }
  },
);

it('does not start persistence or job resources with an empty Channel map', async () => {
  const h = harness({ channels: {} });
  const listReady = vi.spyOn(h.store, 'listReady');
  const setup = vi.spyOn(h.executor, 'setup');
  try {
    await h.manager.start();
    expect(listReady).not.toHaveBeenCalled();
    expect(setup).not.toHaveBeenCalled();
  } finally {
    await h.close();
  }
});

/** A delivery an earlier run left waiting on channel `system`. */
async function seedPending(store: FakeNotificationStore): Promise<string> {
  const now = await store.now();
  await store.create({
    log: {
      id: 'left-over',
      sourceType: 'test',
      messageSnapshot: {},
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    deliveries: [
      {
        id: 'left-over-delivery',
        notificationId: 'left-over',
        channelName: 'system',
        channelType: 'fake',
        recipientSnapshot: { address: 'a@example.com' },
        messageSnapshot: { to: 'a@example.com', text: 'Hello' },
        providerType: 'fake',
        attemptCount: 0,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      },
    ],
  });
  return 'left-over-delivery';
}

it('settles deliveries left waiting when every channel is disabled', async () => {
  const store = new FakeNotificationStore();
  const deliveryId = await seedPending(store);
  const h = harness(
    { channels: { system: { type: 'fake', enabled: false } } },
    store,
  );
  try {
    await h.manager.start();

    expect(await store.getDelivery(deliveryId)).toMatchObject({
      status: 'failed',
      lastError: { code: 'PROVIDER_UNAVAILABLE' },
    });
    expect(h.sent).not.toHaveBeenCalled();
  } finally {
    await h.close();
  }
});

it('recovers every expired lease in batches and refuses a batch size below one', async () => {
  const store = new FakeNotificationStore();
  await seedPending(store);
  const expired = async (id: string): Promise<void> => {
    const delivery = (await store.getDelivery('left-over-delivery'))!;
    await store.create({
      log: {
        id: `log-${id}`,
        sourceType: 'test',
        messageSnapshot: {},
        status: 'processing',
        createdAt: delivery.createdAt,
        updatedAt: delivery.createdAt,
      },
      deliveries: [
        {
          ...delivery,
          id,
          notificationId: `log-${id}`,
          status: 'preparing',
          leaseToken: `lease-${id}`,
          leaseExpiresAt: '2000-01-01T00:00:00.000Z',
        },
      ],
    });
  };
  await expired('stalled-1');
  await expired('stalled-2');
  const h = harness({ channels: { system: { type: 'fake' } } }, store, {
    reconcileBatchSize: 1,
  });
  const recoverExpired = vi.spyOn(store, 'recoverExpired');
  try {
    await h.manager.start();

    // Two full batches of one, then an empty one ends the pass.
    expect(recoverExpired.mock.calls.map(([, limit]) => limit)).toEqual([
      1, 1, 1,
    ]);
    // Both are released for delivery; this pass queues as many as one batch holds.
    for (const id of ['stalled-1', 'stalled-2'])
      expect((await store.getDelivery(id))?.leaseToken).toBeUndefined();
  } finally {
    await h.close();
  }
  expect(() =>
    harness({ channels: {} }, new FakeNotificationStore(), {
      reconcileBatchSize: 0,
    }),
  ).toThrow('reconcileBatchSize must be a positive integer');
});

it('does not queue a delivery again on every pass while its job waits', async () => {
  const store = new FakeNotificationStore();
  await seedPending(store);
  const h = harness({ channels: { system: { type: 'fake' } } }, store);
  // A queue that holds the job, like a busy worker pool.
  const addJob = vi.spyOn(h.executor, 'addJob').mockResolvedValue({
    jobId: '1',
    jobName: 'notification.delivery',
    enqueuedAt: new Date(),
  });
  const reconcile = (): Promise<void> =>
    (h.manager as unknown as { reconcile(): Promise<void> }).reconcile();
  try {
    await h.manager.start();
    await reconcile();
    await reconcile();

    expect(addJob).toHaveBeenCalledTimes(1);
  } finally {
    await h.close();
  }
});

it('closes already-created Channels when a later Channel fails startup', async () => {
  const h = harness({
    channels: {
      working: { provider: 'working' },
      broken: { provider: 'broken' },
    },
  });
  const close = vi.fn(async () => undefined);
  class WorkingChannel implements ChannelInstance {
    static readonly type: string = 'working';
    validateMessage(message: unknown) {
      return { message: message as object, recipients: [{}] };
    }
    async prepare({ message }: ChannelPreparationInput): Promise<object> {
      return message;
    }
    async send(): Promise<ProviderSendResult> {
      return { status: 'accepted' };
    }
    close = close;
  }
  class BrokenChannel extends WorkingChannel {
    static override readonly type = 'broken';
    constructor() {
      super();
      throw new Error('startup failed');
    }
  }
  h.registry
    .registerChannelType(WorkingChannel)
    .registerChannelType(BrokenChannel);
  try {
    await expect(h.manager.start()).rejects.toThrow('startup failed');
    expect(close).toHaveBeenCalledOnce();
  } finally {
    await h.close();
  }
});

it('keeps disabled placeholder configurations compatible', () => {
  expect(() =>
    createNotificationRegistry().validate({
      channels: { placeholder: { enabled: false } },
    } as unknown as NotificationConfigInput),
  ).not.toThrow();
});
