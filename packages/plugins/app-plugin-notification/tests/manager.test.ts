import {
  createDatabaseNotificationDeliveryStore,
  type NotificationDeliveryStore,
} from '@nocobase/notification';
import { createNotificationTestDatabase } from './helpers/database.js';
import { createLogger } from '@nocobase/logging';
import type { DatabaseManager } from '@nocobase/db';
import { describe, expect, it, vi } from 'vitest';

import type {
  ChannelInstance,
  ChannelPreparationInput,
} from '@nocobase/notification';
import { createNotificationManager } from '@nocobase/notification';
import type {
  NotificationProviderCapabilities,
  NotificationProviderSendInput,
  ProviderSendResult,
} from '@nocobase/notification';
import { FakeNotificationStore } from './helpers/fake-notification-store.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';

describe('NotificationManager delivery lifecycle', () => {
  it('delivers a credential with the real database store without retaining any notification rows', async () => {
    const db = await createNotificationTestDatabase();
    const send = vi.fn(
      async (
        _input: NotificationProviderSendInput,
      ): Promise<ProviderSendResult> => ({ status: 'accepted' }),
    );
    const { manager } = createEmailManagerHarness({
      send,
      store: createDatabaseNotificationDeliveryStore(db.database),
    });
    try {
      await manager.sendTransient({
        channel: 'email',
        message: { body: '/invite/token#verification=proof' },
      });
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          message: { body: '/invite/token#verification=proof' },
        }),
      );
      for (const table of [
        'notificationDispatches',
        'notificationDeliveries',
        'notificationDeliveryAttempts',
      ]) {
        expect(
          await db.database
            .connection()
            .query.selectFrom(table)
            .selectAll()
            .execute(),
        ).toEqual([]);
      }
    } finally {
      await manager.close();
      await db.destroy();
    }
  });

  it.each(['accepted', 'failed', 'submission_unknown'] as const)(
    'keeps sensitive %s deliveries out of durable storage and sanitizes errors',
    async (status) => {
      const secret = '/invite/share-token#verification=private-proof';
      const send = vi.fn(async (): Promise<ProviderSendResult> =>
        status === 'accepted'
          ? { status, providerMessageId: secret }
          : status === 'failed'
            ? {
                status,
                error: { message: secret, category: 'recipient' },
                disposition: 'same_provider',
              }
            : { status, error: { message: secret, category: 'timeout' } },
      );
      const { manager, store } = createEmailManagerHarness({ send });
      const persist = vi.spyOn(store, 'createOrGetByIdempotency');
      const results = await manager.sendTransient({
        channel: 'email',
        message: { body: secret },
      });
      expect(send).toHaveBeenCalledOnce();
      expect(send.mock.calls[0]).toBeDefined();
      expect(results[0]?.status).toBe(status);
      if (status !== 'accepted')
        expect(results[0]).toMatchObject({
          error: { category: status === 'failed' ? 'recipient' : 'timeout' },
        });
      expect(JSON.stringify(results)).not.toContain(secret);
      expect(persist).not.toHaveBeenCalled();
      expect(await store.listLogs()).toEqual([]);
      await manager.close();
    },
  );

  it('does not persist sensitive preparation failures', async () => {
    const send = vi.fn(async () => ({ status: 'accepted' }) as const);
    const { manager, store } = createEmailManagerHarness({
      send,
      prepare: () => {
        throw new Error('private-proof');
      },
    });
    const result = await manager.sendTransient({
      channel: 'email',
      message: { body: 'secret' },
    });
    expect(result).toMatchObject([
      { status: 'failed', error: { category: 'channel' } },
    ]);
    expect(JSON.stringify(result)).not.toContain('private-proof');
    expect(send).not.toHaveBeenCalled();
    expect(await store.listLogs()).toEqual([]);
    await manager.close();
  });

  it('deduplicates repeated sends and rejects reuse with different content', async () => {
    const send = vi.fn(async () => ({ status: 'accepted' }) as const);
    const { manager } = createEmailManagerHarness({ send });
    const input = {
      idempotencyKey: 'order-won:42:user-7:email',
      messages: { email: { title: 'Order won', body: 'Order 42 was won.' } },
    };

    const first = await manager.send(input);
    const repeated = await manager.send(input);

    expect(first.deduplicated).toBe(false);
    expect(repeated).toMatchObject({
      notificationId: first.notificationId,
      idempotencyKey: input.idempotencyKey,
      deduplicated: true,
      status: 'completed',
    });
    expect(send).toHaveBeenCalledOnce();
    await expect(
      manager.getByIdempotencyKey(input.idempotencyKey),
    ).resolves.toMatchObject({
      notificationId: first.notificationId,
      terminal: true,
      summary: { accepted: 1 },
    });
    await expect(
      manager.send({
        ...input,
        messages: { email: { title: 'Order won', body: 'Different body.' } },
      }),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_CONFLICT' });

    await manager.close();
  });

  it('derives a self-consistent status snapshot from one Delivery read', async () => {
    const store = new StaleLogStatusNotificationStore();
    const { manager } = createEmailManagerHarness({
      store,
      send: async () => ({ status: 'accepted' }),
    });

    const sent = await manager.send({
      idempotencyKey: 'consistent-status-snapshot-1',
      messages: { email: { body: 'Consistent status.' } },
    });

    await expect(
      manager.getNotification(sent.notificationId),
    ).resolves.toMatchObject({
      status: 'completed',
      terminal: true,
      summary: { accepted: 1, pending: 0 },
      deliveries: [{ status: 'accepted' }],
    });

    await manager.close();
  });

  it('emits process-local status events without awaiting listener work', async () => {
    const { manager } = createEmailManagerHarness({
      send: async () => ({ status: 'accepted' }),
    });
    const listener = vi.fn(async () => new Promise<void>(() => undefined));
    const unsubscribe = manager.onStatusChanged(
      { idempotencyKey: 'status-event-1' },
      listener,
    );

    const result = await manager.send({
      idempotencyKey: 'status-event-1',
      messages: { email: { body: 'Status event.' } },
    });
    await vi.waitFor(() => expect(listener).toHaveBeenCalled());

    expect(result.status).toBe('completed');
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'status-event-1',
        notificationId: result.notificationId,
      }),
    );
    unsubscribe();
    await manager.close();
  });

  it('does not emit an older status snapshot after a newer one', async () => {
    const store = new DelayedLogNotificationStore();
    const send = vi
      .fn<
        (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
      >()
      .mockResolvedValueOnce({
        status: 'failed',
        disposition: 'never',
        error: { message: 'rejected', category: 'provider' },
      })
      .mockResolvedValueOnce({ status: 'accepted' });
    const { manager } = createEmailManagerHarness({ send, store });
    const sent = await manager.send({
      idempotencyKey: 'status-event-order-1',
      messages: { email: { body: 'Ordered status event.' } },
    });
    const gate = store.delayNextLogRead();
    const statuses: string[] = [];
    const unsubscribe = manager.onStatusChanged(
      { notificationId: sent.notificationId },
      (event) => {
        statuses.push(event.status);
      },
    );
    await gate.captured;

    await manager.retryDelivery({
      deliveryId: sent.deliveries[0]!.id,
      reason: 'Retry after correcting the terminal failure.',
    });
    await vi.waitFor(() => expect(statuses).toContain('completed'));
    gate.release();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(statuses.at(-1)).toBe('completed');
    unsubscribe();
    await manager.close();
  });

  it('retries terminal failed Deliveries and records the retry resolution', async () => {
    const send = vi
      .fn<
        (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
      >()
      .mockResolvedValueOnce({
        status: 'failed',
        disposition: 'never',
        error: { message: 'rejected', category: 'provider' },
      })
      .mockResolvedValueOnce({ status: 'accepted' });
    const { manager, store } = createEmailManagerHarness({ send });
    const sent = await manager.send({
      idempotencyKey: 'retry-failed-1',
      messages: { email: { body: 'Retry failure.' } },
    });

    expect(sent.deliveries[0]).toMatchObject({ status: 'failed' });
    await expect(
      manager.retryDelivery({
        deliveryId: sent.deliveries[0]!.id,
        reason: '   ',
      }),
    ).rejects.toMatchObject({
      code: 'NOTIFICATION_DELIVERY_RETRY_NOT_ALLOWED',
      message: expect.stringContaining('reason'),
    });
    await expect(
      manager.retryDelivery({
        deliveryId: sent.deliveries[0]!.id,
        reason: 'Retry after correcting the terminal failure.',
      }),
    ).resolves.toMatchObject({ status: 'accepted', attemptCount: 2 });
    await expect(
      store.listAttempts(sent.deliveries[0]!.id),
    ).resolves.toMatchObject([
      { sequence: 1, retryResolution: undefined },
      {
        sequence: 2,
        retryResolution: { type: 'terminal_failure' },
      },
    ]);

    await manager.close();
  });

  it('uses the configured retry policy and exposes retrying status', async () => {
    const send = vi
      .fn<
        (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
      >()
      .mockResolvedValueOnce({
        status: 'failed',
        disposition: 'same_provider',
        error: { message: 'temporarily unavailable', category: 'provider' },
      })
      .mockResolvedValueOnce({ status: 'accepted' });
    const { manager } = createEmailManagerHarness({
      send,
      retry: { maxAttempts: 2, intervalMs: 5_000 },
    });

    const sent = await manager.send({
      idempotencyKey: 'retrying-status-1',
      messages: { email: { body: 'Retry later.' } },
    });

    expect(sent).toMatchObject({
      status: 'processing',
      deliveries: [{ status: 'retrying', nextRunAt: expect.any(String) }],
    });

    await manager.close();
  });

  it('dispatches a scheduled retry at nextRunAt without waiting for reconciliation', async () => {
    vi.useFakeTimers();
    try {
      const send = vi
        .fn<
          (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
        >()
        .mockResolvedValueOnce({
          status: 'failed',
          disposition: 'same_provider',
          error: { message: 'temporarily unavailable', category: 'provider' },
        })
        .mockResolvedValueOnce({ status: 'accepted' });
      const { manager } = createEmailManagerHarness({
        send,
        reconcileIntervalMs: 60_000,
        retry: { maxAttempts: 2, intervalMs: 1_000 },
      });

      const sent = await manager.send({
        idempotencyKey: 'retry-timer-1',
        messages: { email: { body: 'Retry on schedule.' } },
      });
      expect(sent.deliveries[0]).toMatchObject({ status: 'retrying' });
      expect(send).toHaveBeenCalledOnce();

      await vi.advanceTimersByTimeAsync(999);
      expect(send).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(1);
      expect(send).toHaveBeenCalledTimes(2);
      await expect(
        manager.getNotification(sent.notificationId),
      ).resolves.toMatchObject({
        status: 'completed',
        deliveries: [{ status: 'accepted', attemptCount: 2 }],
      });

      await manager.close();
    } finally {
      vi.useRealTimers();
    }
  });

  it('applies saved retry settings to the next delivery without a restart', async () => {
    vi.useFakeTimers();
    try {
      const failure: ProviderSendResult = {
        status: 'failed',
        disposition: 'same_provider',
        error: { message: 'temporarily unavailable', category: 'provider' },
      };
      const send = vi
        .fn<
          (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
        >()
        .mockResolvedValueOnce(failure)
        .mockResolvedValueOnce(failure)
        .mockResolvedValueOnce({ status: 'accepted' });
      let retry: { maxAttempts?: number; intervalMs?: number } = {};
      const { manager } = createEmailManagerHarness({
        send,
        reconcileIntervalMs: 60_000,
        currentRetry: () => retry,
      });

      // One attempt by default: the failure is final.
      const first = await manager.send({
        idempotencyKey: 'live-retry-1',
        messages: { email: { body: 'Before the change.' } },
      });
      expect(first.deliveries[0]).toMatchObject({ status: 'failed' });

      retry = { maxAttempts: 2, intervalMs: 2_000 };
      expect(manager.deliverySettings().retry).toMatchObject({
        maxAttempts: 2,
        intervalMs: 2_000,
      });
      const second = await manager.send({
        idempotencyKey: 'live-retry-2',
        messages: { email: { body: 'After the change.' } },
      });
      expect(second.deliveries[0]).toMatchObject({ status: 'retrying' });
      await vi.advanceTimersByTimeAsync(1_999);
      expect(send).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(send).toHaveBeenCalledTimes(3);

      await manager.close();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not retry an unknown Delivery', async () => {
    const send = vi
      .fn<
        (input: NotificationProviderSendInput) => Promise<ProviderSendResult>
      >()
      .mockResolvedValueOnce({
        status: 'submission_unknown',
        error: { message: 'connection lost', category: 'network' },
      });
    const { manager } = createEmailManagerHarness({ send });
    const sent = await manager.send({
      idempotencyKey: 'retry-unknown-unsafe-1',
      messages: { email: { body: 'Unknown result.' } },
    });
    expect(sent.deliveries[0]).toMatchObject({ status: 'unknown' });
    await expect(
      manager.retryDelivery({
        deliveryId: sent.deliveries[0]!.id,
        reason: 'Provider result must be confirmed externally first.',
      }),
    ).rejects.toMatchObject({
      code: 'NOTIFICATION_DELIVERY_RETRY_NOT_ALLOWED',
    });

    await manager.close();
  });
});

describe('NotificationManager with channels changed at runtime', () => {
  it('adds, rebuilds, disables and removes channels from the current configuration without a restart', async () => {
    type TokenConfig = {
      readonly type: 'token';
      readonly token: string;
      readonly enabled?: boolean;
    };
    let channels: Record<string, TokenConfig> = {};
    const sent: string[] = [];
    const closed: string[] = [];
    let release: (() => void) | undefined;
    class TokenChannel implements ChannelInstance {
      static readonly type = 'token';
      constructor(
        _context: unknown,
        private readonly config: TokenConfig,
      ) {}
      validateMessage(message: unknown) {
        return {
          message: message as object,
          recipients: [{ address: 'ops@example.com' }],
        };
      }
      async prepare({ message }: ChannelPreparationInput): Promise<object> {
        return message;
      }
      async send({
        message,
      }: NotificationProviderSendInput): Promise<ProviderSendResult> {
        if ((message as { readonly hold?: boolean }).hold)
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        sent.push(this.config.token);
        return { status: 'accepted' };
      }
      async close(): Promise<void> {
        closed.push(this.config.token);
      }
    }
    const manager = createNotificationManager({
      database: {} as DatabaseManager,
      executor: new InlineJobExecutor(),
      logger: createLogger({ level: 'silent' }),
      config: { channels: {} },
      currentConfig: () => ({ channels }),
      store: new FakeNotificationStore(),
    });
    manager.registry.registerChannelType(TokenChannel as never);
    const send = (key: string, message: object = {}) =>
      manager.send({
        idempotencyKey: key,
        messages: { ops: message },
      } as never);

    // Added: the next delivery starts it.
    channels = { ops: { type: 'token', token: 'first' } };
    await expect(send('added')).resolves.toMatchObject({
      deliveries: [{ status: 'accepted' }],
    });
    expect(sent).toEqual(['first']);
    expect((await manager.channels()).map((channel) => channel.name)).toEqual([
      'ops',
    ]);

    // Credentials edited while a send runs: it finishes on the old instance, the next delivery uses the new one, and
    // the old instance closes once its send is done.
    const running = send('running', { hold: true });
    await vi.waitFor(() => expect(release).toBeDefined());
    channels = { ops: { type: 'token', token: 'second' } };
    await expect(send('edited')).resolves.toMatchObject({
      deliveries: [{ status: 'accepted' }],
    });
    expect(closed).toEqual([]);
    release!();
    await expect(running).resolves.toMatchObject({
      deliveries: [{ status: 'accepted' }],
    });
    expect(sent).toEqual(['first', 'second', 'first']);
    await vi.waitFor(() => expect(closed).toEqual(['first']));

    // Disabled: no new delivery reaches it, and its instance closes.
    channels = { ops: { type: 'token', token: 'second', enabled: false } };
    await expect(send('disabled')).rejects.toThrow(/not enabled/u);
    await vi.waitFor(() => expect(closed).toEqual(['first', 'second']));

    // Enabled again, then deleted.
    channels = { ops: { type: 'token', token: 'third' } };
    await expect(send('enabled')).resolves.toMatchObject({
      deliveries: [{ status: 'accepted' }],
    });
    channels = {};
    await expect(send('deleted')).rejects.toThrow(/not enabled/u);
    await vi.waitFor(() =>
      expect(closed).toEqual(['first', 'second', 'third']),
    );
    expect(await manager.channels()).toEqual([]);
    expect(sent).toEqual(['first', 'second', 'first', 'third']);
    await manager.close();
  });
});

function createEmailManagerHarness(input: {
  readonly send: (
    input: NotificationProviderSendInput,
  ) => Promise<ProviderSendResult>;
  readonly capabilities?: NotificationProviderCapabilities;
  readonly store?: NotificationDeliveryStore;
  readonly prepare?: (message: object) => object | Promise<object>;
  readonly retry?: {
    readonly maxAttempts?: number;
    readonly intervalMs?: number;
  };
  /** The retry settings as they are now, read on each use like the application's configuration. */
  readonly currentRetry?: () => {
    readonly maxAttempts?: number;
    readonly intervalMs?: number;
  };
  readonly reconcileIntervalMs?: number;
}) {
  const store = input.store ?? new FakeNotificationStore();
  const manager = createNotificationManager({
    database: {} as DatabaseManager,
    executor: new InlineJobExecutor(),
    logger: createLogger({ level: 'silent' }),
    config: {
      channels: { email: { type: 'fake' } },
      retry: input.retry,
    },
    ...(input.currentRetry
      ? {
          currentConfig: () => ({
            channels: { email: { type: 'fake' } },
            retry: input.currentRetry!(),
          }),
        }
      : {}),
    reconcileIntervalMs: input.reconcileIntervalMs,
    store,
  });
  class FakeChannel implements ChannelInstance {
    static readonly type = 'fake';
    readonly capabilities = input.capabilities;
    validateMessage(message: unknown) {
      return {
        message: message as object,
        recipients: [{ address: 'buyer@example.com' }],
      };
    }
    async prepare({ message }: ChannelPreparationInput): Promise<object> {
      return input.prepare ? input.prepare(message) : message;
    }
    send = input.send;
  }
  manager.registry.registerChannelType(FakeChannel);
  return { manager, store };
}

class DelayedLogNotificationStore extends FakeNotificationStore {
  private nextLogRead?: {
    readonly captured: () => void;
    readonly released: Promise<void>;
  };

  delayNextLogRead(): {
    readonly captured: Promise<void>;
    readonly release: () => void;
  } {
    let capture!: () => void;
    let release!: () => void;
    const captured = new Promise<void>((resolve) => {
      capture = resolve;
    });
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.nextLogRead = { captured: capture, released };
    return { captured, release };
  }

  override async getLog(id: string) {
    const gate = this.nextLogRead;
    if (gate) this.nextLogRead = undefined;
    const snapshot = await super.getLog(id);
    if (gate) {
      gate.captured();
      await gate.released;
    }
    return snapshot;
  }
}

class StaleLogStatusNotificationStore extends FakeNotificationStore {
  override async getLog(id: string) {
    const log = await super.getLog(id);
    return log ? { ...log, status: 'pending' as const } : undefined;
  }
}
