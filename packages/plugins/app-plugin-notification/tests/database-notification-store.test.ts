import type { DatabaseManager } from '@nocobase/db';
import { type TestDatabase } from '@nocobase/app-testing/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createLogger } from '@nocobase/logging';

import { ChannelManager } from '../server/channel-manager.js';
import { NotificationLogs } from '../server/logs.js';

import {
  DatabaseNotificationStore,
  type NotificationAttemptRecord,
  type NotificationDeliveryRecord,
  type NotificationLogBundle,
} from '../server/store.js';
import { createNotificationTestDatabase } from './helpers/database.js';

describe('DatabaseNotificationStore', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;
  let store: DatabaseNotificationStore;

  beforeEach(async () => {
    testDatabase = await createNotificationTestDatabase();
    database = testDatabase.database;
    store = new DatabaseNotificationStore(database);
  });

  afterEach(async () => {
    await testDatabase.destroy();
  });

  it('restores skipped recipients on replay, including a dispatch with no deliveries', async () => {
    const initial = withIdempotency(createBundle(), 'event', 'fingerprint');
    const skipped = [
      { userId: 'recipient', channelType: 'email', reason: 'preference' },
    ] as const;
    await store.createOrGetByIdempotency({
      log: { ...initial.log, skipped },
      deliveries: [],
    });
    const replay = await store.createOrGetByIdempotency(initial);
    expect(replay).toMatchObject({
      outcome: 'existing',
      bundle: { log: { skipped, status: 'completed' }, deliveries: [] },
    });
  });

  it('stores the error of a failed delivery as text with credentials, URLs and addresses removed', async () => {
    const bundle = createBundle();
    const secret =
      'SMTP login failed for alice@example.com: password=hunter2 at smtp://mailer:hunter2@smtp.example.com:587/?token=abc ';
    await store.create({
      ...bundle,
      deliveries: [
        {
          ...bundle.deliveries[0],
          status: 'failed',
          // An object, as the manager records a recipient it could not reach; SQLite refuses to bind one.
          lastError: {
            code: 'RECIPIENT_UNSUPPORTED',
            message: secret.repeat(40),
          },
        },
      ],
    });

    const stored = await store.getDelivery('delivery-1');
    const message = stored?.lastError?.message ?? '';
    expect(stored?.lastError?.code).toBe('RECIPIENT_UNSUPPORTED');
    expect(message.length).toBeLessThanOrEqual(1_000);
    expect(message).toContain('al***@example.com');
    expect(message).toContain('password=[redacted]');
    expect(message).toContain('smtp://smtp.example.com:587/[redacted]');
    expect(message).not.toMatch(/hunter2|alice@|token=abc/u);
  });

  it('shows an error stored before sanitizing existed without its secrets', async () => {
    await store.create(createBundle());
    await database
      .query()
      .updateTable('notificationDeliveries')
      .set({
        status: 'failed',
        lastError: JSON.stringify({
          code: 'SMTP',
          message: 'Login failed: auth.pass=hunter2 for alice@corp',
        }),
      })
      .where('id', '=', 'delivery-1')
      .execute();

    const shown = await new NotificationLogs(store).getDelivery('delivery-1');

    expect(shown?.delivery.lastError).toEqual({
      code: 'SMTP',
      message: 'Login failed: auth.pass=[redacted] for al***@corp',
    });
  });

  it('replaces a credential whose end is unknown to the end of the message, when storing and when showing', async () => {
    const unclosed = `SMTP rejected the login: auth.pass="${'s'.repeat(5_000)} trailing`;
    const bundle = createBundle();
    await store.create({
      ...bundle,
      deliveries: [
        {
          ...bundle.deliveries[0],
          status: 'failed',
          lastError: { code: 'SMTP', message: unclosed },
        },
      ],
    });
    const masked = 'SMTP rejected the login: auth.pass=[redacted]';
    expect((await store.getDelivery('delivery-1'))?.lastError?.message).toBe(
      masked,
    );

    // An error stored by an earlier release, with the closing quote never written.
    await database
      .query()
      .updateTable('notificationDeliveries')
      .set({
        lastError: JSON.stringify({
          code: 'SMTP',
          message: 'SMTP rejected the login: auth.pass="hunter2 and the rest',
        }),
      })
      .where('id', '=', 'delivery-1')
      .execute();
    expect(
      (await new NotificationLogs(store).getDelivery('delivery-1'))?.delivery
        .lastError?.message,
    ).toBe(masked);
  });

  it('removes an unclosed credential inside a URL when storing an error and when showing an older one', async () => {
    const leaked =
      'Webhook failed: POST https://example.invalid/hook?token="VALUE-secret';
    const masked = 'Webhook failed: POST https://example.invalid/[redacted]';
    const bundle = createBundle();
    await store.create({
      ...bundle,
      deliveries: [
        {
          ...bundle.deliveries[0],
          status: 'failed',
          lastError: { code: 'WEBHOOK', message: leaked },
        },
      ],
    });
    expect((await store.getDelivery('delivery-1'))?.lastError?.message).toBe(
      masked,
    );

    // The same error as an earlier release stored it, unsanitized.
    await database
      .query()
      .updateTable('notificationDeliveries')
      .set({ lastError: JSON.stringify({ code: 'WEBHOOK', message: leaked }) })
      .where('id', '=', 'delivery-1')
      .execute();
    const shown = await new NotificationLogs(store).getDelivery('delivery-1');
    expect(shown?.delivery.lastError?.message).toBe(masked);
    expect(JSON.stringify(shown)).not.toContain('VALUE-secret');
  });

  it('never hands one worker the claim another worker made meanwhile', async () => {
    await store.create(createBundle());
    // Worker B recovers and claims the delivery between worker A's claim and A reading it back: the second query of
    // the claim, its read, runs only after B's update.
    const query = database.query.bind(database);
    const takeover = (): Promise<unknown> =>
      query()
        .updateTable('notificationDeliveries')
        .set({ status: 'submitting', leaseToken: 'lease-b' })
        .where('id', '=', 'delivery-1')
        .execute();
    const afterTakeover = <T extends object>(builder: T): T =>
      new Proxy(builder, {
        get(target, property, receiver) {
          const value: unknown = Reflect.get(target, property, receiver);
          if (typeof value !== 'function') return value;
          if (property === 'execute' || property === 'executeTakeFirst')
            return async (...args: unknown[]) => {
              await takeover();
              return (value as (...a: unknown[]) => unknown).apply(
                target,
                args,
              );
            };
          return (...args: unknown[]) => {
            const result: unknown = (
              value as (...a: unknown[]) => unknown
            ).apply(target, args);
            return result && typeof result === 'object'
              ? afterTakeover(result)
              : result;
          };
        },
      });
    let calls = 0;
    vi.spyOn(database, 'query').mockImplementation(() => {
      calls += 1;
      return calls === 2 ? afterTakeover(query()) : query();
    });

    const claimed = await store.claimDelivery(
      'delivery-1',
      'lease-a',
      '2026-08-24T00:01:00.000Z',
    );
    vi.mocked(database.query).mockRestore();

    expect(claimed).toBeUndefined();
    // Nor can a worker start a second attempt on a delivery already being submitted.
    await expect(
      store.startAttempt(
        { ...createBundle().deliveries[0], leaseToken: 'lease-b' },
        createAttempt(),
        '2026-08-24T00:02:00.000Z',
      ),
    ).resolves.toBeUndefined();
  });

  it('sends once when another instance takes the delivery over while the first one stalls in its claim', async () => {
    await store.create(createBundle());
    const sends: string[] = [];
    let releaseB!: () => void;
    const heldB = new Promise<void>((resolve) => (releaseB = resolve));
    let resumeA!: () => void;
    const pausedA = new Promise<void>((resolve) => (resumeA = resolve));
    let reachedA!: () => void;
    const stalledA = new Promise<void>((resolve) => (reachedA = resolve));
    // Instance A's database: once its claim has updated the row, its next statement waits, like a paused process.
    let claimedA = false;
    const stall = <T extends object>(builder: T, claiming = false): T =>
      new Proxy(builder, {
        get(target, property, receiver) {
          const value: unknown = Reflect.get(target, property, receiver);
          if (typeof value !== 'function') return value;
          const call = (args: unknown[]): unknown =>
            (value as (...a: unknown[]) => unknown).apply(target, args);
          if (property === 'execute' || property === 'executeTakeFirst')
            return async (...args: unknown[]) => {
              if (claimedA) {
                claimedA = false;
                reachedA();
                await pausedA;
              }
              const result = await call(args);
              if (claiming) claimedA = true;
              return result;
            };
          return (...args: unknown[]) => {
            const result = call(args);
            const claimUpdate =
              claiming ||
              (property === 'set' &&
                (args[0] as { status?: string })?.status === 'preparing');
            return result && typeof result === 'object'
              ? stall(result, claimUpdate)
              : result;
          };
        },
      });
    const databaseA = Object.create(database) as DatabaseManager;
    databaseA.query = () => stall(database.query());
    const instance = (
      name: 'a' | 'b',
      instanceStore: DatabaseNotificationStore,
    ) => {
      const manager = new ChannelManager({
        logger: createLogger({ level: 'silent' }),
        store: instanceStore,
        // No heartbeat runs during the test: A stalls the way a paused process does.
        leaseMs: 600_000,
      });
      manager.register('email', {
        channel: {
          type: 'email',
          validateMessage: (message: object) => ({ message, recipients: [{}] }),
          prepare: async (input): Promise<object> => input.message,
        },
        provider: {
          type: 'fake',
          async send() {
            sends.push(name);
            if (name === 'b') await heldB;
            return { status: 'accepted' } as const;
          },
        },
      });
      return manager;
    };
    const a = instance('a', new DatabaseNotificationStore(databaseA));
    const b = instance('b', store);

    const sendingA = a.send('delivery-1');
    await stalledA;
    // A's lease runs out while it stalls; B recovers the delivery, claims it and starts submitting it.
    await database
      .query()
      .updateTable('notificationDeliveries')
      .set({ leaseExpiresAt: '2000-01-01T00:00:00.000Z' })
      .where('id', '=', 'delivery-1')
      .execute();
    await store.recoverExpired(new Date().toISOString());
    const sendingB = b.send('delivery-1');
    await vi.waitFor(() => expect(sends).toEqual(['b']));
    resumeA();
    await expect(sendingA).resolves.toBeUndefined();
    releaseB();

    await expect(sendingB).resolves.toMatchObject({ status: 'accepted' });
    expect(sends).toEqual(['b']);
    expect(await store.listAttempts('delivery-1')).toHaveLength(1);
  });

  it('lists log details without a query per log or delivery', async () => {
    for (const index of [1, 2, 3]) {
      const createdAt = `2026-08-24T00:00:0${index}.000Z`;
      const deliveries = ['a', 'b'].map(
        (suffix): NotificationDeliveryRecord => ({
          ...createBundle().deliveries[0],
          id: `delivery-${index}-${suffix}`,
          notificationId: `notification-${index}`,
          recipientKey: `user${index}${suffix}@example.com`,
          createdAt,
          updatedAt: createdAt,
        }),
      );
      await store.create({
        log: {
          ...createBundle().log,
          id: `notification-${index}`,
          createdAt,
          updatedAt: createdAt,
        },
        deliveries,
      });
    }
    const perItem = [
      vi.spyOn(store, 'listDeliveries'),
      vi.spyOn(store, 'listAttempts'),
      vi.spyOn(store, 'listRetryAudits'),
    ];
    const deliveriesOf = vi.spyOn(store, 'listDeliveriesOf');
    const attemptsOf = vi.spyOn(store, 'listAttemptsOf');
    const auditsOf = vi.spyOn(store, 'listRetryAuditsOf');

    const details = await new NotificationLogs(store).listDetails(10);

    expect(details.map(({ log }) => log.id)).toEqual([
      'notification-3',
      'notification-2',
      'notification-1',
    ]);
    expect(
      details.map(({ deliveries }) =>
        deliveries.map(({ delivery }) => delivery.recipientKey).sort(),
      ),
    ).toEqual([
      ['us***@example.com', 'us***@example.com'],
      ['us***@example.com', 'us***@example.com'],
      ['us***@example.com', 'us***@example.com'],
    ]);
    for (const spy of perItem) expect(spy).not.toHaveBeenCalled();
    // The page's logs read their deliveries once, and the details read deliveries, attempts and audits once each.
    expect(deliveriesOf).toHaveBeenCalledTimes(2);
    expect(attemptsOf).toHaveBeenCalledTimes(1);
    expect(auditsOf).toHaveBeenCalledTimes(1);
  });

  it('persists a delivery lifecycle and rejects stale state transitions', async () => {
    const bundle = createBundle();
    await store.create(bundle);

    await expect(
      store.listReady('2026-08-24T00:00:00.000Z'),
    ).resolves.toMatchObject([
      {
        id: 'delivery-1',
        status: 'pending',
      },
    ]);

    const claimed = await store.claimDelivery(
      'delivery-1',
      'lease-1',
      '2026-08-24T00:01:00.000Z',
    );
    expect(claimed).toMatchObject({
      status: 'preparing',
      leaseToken: 'lease-1',
    });
    await expect(
      store.claimDelivery('delivery-1', 'lease-2', '2026-08-24T00:02:00.000Z'),
    ).resolves.toBeUndefined();

    const attempt = createAttempt();
    const started = await store.startAttempt(
      {
        ...claimed!,
        providerIdempotency: {
          startedAt: '2026-08-24T00:00:01.000Z',
          expiresAt: '2026-08-25T00:00:01.000Z',
        },
      },
      attempt,
      '2026-08-24T00:01:00.000Z',
    );
    expect(started?.providerIdempotency).toEqual({
      startedAt: '2026-08-24T00:00:01.000Z',
      expiresAt: '2026-08-25T00:00:01.000Z',
    });
    expect(started).toMatchObject({ attemptCount: 1 });
    await expect(
      store.startAttempt(
        claimed!,
        { ...attempt, id: 'attempt-stale' },
        '2026-08-24T00:01:00.000Z',
      ),
    ).resolves.toBeUndefined();

    const finishedAttempt: NotificationAttemptRecord = {
      ...attempt,
      status: 'accepted',
      finishedAt: '2026-08-24T00:00:02.000Z',
      providerMessageId: 'provider-message-1',
    };
    const finished = await store.finishAttemptAndDelivery(
      finishedAttempt,
      started!,
      'accepted',
    );
    expect(finished).toMatchObject({
      status: 'accepted',
      leaseToken: undefined,
      leaseExpiresAt: undefined,
    });
    await expect(store.getLog('notification-1')).resolves.toMatchObject({
      status: 'completed',
      messageSnapshot: { email: { subject: 'Hello' } },
    });
  });

  it('returns an expired preparation lease to pending', async () => {
    await store.create(createBundle());
    await store.claimDelivery(
      'delivery-1',
      'expired-lease',
      '2026-08-24T00:01:00.000Z',
    );

    await expect(
      store.recoverExpired('2026-08-24T00:02:00.000Z'),
    ).resolves.toMatchObject([{ id: 'delivery-1', status: 'pending' }]);
    await expect(store.getDelivery('delivery-1')).resolves.toMatchObject({
      status: 'pending',
    });
    await expect(store.getLog('notification-1')).resolves.toMatchObject({
      status: 'pending',
    });
  });

  it('does not claim a retry before nextRunAt', async () => {
    await store.create(createBundle());
    const claimed = await store.claimDelivery(
      'delivery-1',
      'lease-1',
      '2026-08-25T00:01:00.000Z',
    );
    const attempt = createAttempt();
    const started = await store.startAttempt(
      claimed!,
      attempt,
      '2026-08-25T00:01:00.000Z',
    );
    await store.finishAttemptAndDelivery(
      {
        ...attempt,
        status: 'failed',
        finishedAt: '2026-08-25T00:00:01.000Z',
        error: { message: 'retry later' },
      },
      started!,
      'failed',
      { message: 'retry later' },
      '2099-01-01T00:00:00.000Z',
    );

    await expect(
      store.claimDelivery('delivery-1', 'lease-2', '2026-08-25T00:02:00.000Z'),
    ).resolves.toBeUndefined();
  });

  it('derives notification status from current Delivery states', async () => {
    const bundle = createBundle();
    await store.create({
      ...bundle,
      deliveries: [
        ...bundle.deliveries,
        { ...bundle.deliveries[0]!, id: 'delivery-2' },
      ],
    });
    const first = await store.claimDelivery(
      'delivery-1',
      'lease-1',
      '2026-08-25T00:01:00.000Z',
    );
    const firstAttempt = createAttempt();
    const firstStarted = await store.startAttempt(
      first!,
      firstAttempt,
      '2026-08-25T00:01:00.000Z',
    );
    await store.finishAttemptAndDelivery(
      {
        ...firstAttempt,
        status: 'accepted',
        finishedAt: '2026-08-25T00:00:01.000Z',
      },
      firstStarted!,
      'accepted',
    );
    await expect(store.getLog('notification-1')).resolves.toMatchObject({
      status: 'processing',
    });

    const second = await store.claimDelivery(
      'delivery-2',
      'lease-2',
      '2026-08-25T00:01:00.000Z',
    );
    const secondAttempt = {
      ...createAttempt(),
      id: 'attempt-2',
      deliveryId: 'delivery-2',
    };
    const secondStarted = await store.startAttempt(
      second!,
      secondAttempt,
      '2026-08-25T00:01:00.000Z',
    );
    await store.finishAttemptAndDelivery(
      {
        ...secondAttempt,
        status: 'accepted',
        finishedAt: '2026-08-25T00:00:02.000Z',
      },
      secondStarted!,
      'accepted',
    );
    await expect(store.getLog('notification-1')).resolves.toMatchObject({
      status: 'completed',
    });
  });

  it('marks an expired Provider submission lease as unknown', async () => {
    await store.create(createBundle());
    const claimed = await store.claimDelivery(
      'delivery-1',
      'expired-submission',
      '2026-08-24T00:01:00.000Z',
    );
    await store.startAttempt(
      claimed!,
      createAttempt(),
      '2026-08-24T00:01:00.000Z',
    );

    await expect(
      store.recoverExpired('2026-08-24T00:02:00.000Z'),
    ).resolves.toMatchObject([{ id: 'delivery-1', status: 'unknown' }]);
    await expect(store.getDelivery('delivery-1')).resolves.toMatchObject({
      status: 'unknown',
      lastError: { code: 'LEASE_EXPIRED' },
    });
    await expect(store.listAttempts('delivery-1')).resolves.toMatchObject([
      {
        id: 'attempt-1',
        status: 'unknown',
        finishedAt: '2026-08-24T00:02:00.000Z',
        error: { code: 'LEASE_EXPIRED' },
      },
    ]);
    await expect(
      store.finishAttemptAndDelivery(
        {
          ...createAttempt(),
          status: 'accepted',
          finishedAt: '2026-08-24T00:03:00.000Z',
        },
        (await store.getDelivery('delivery-1'))!,
        'accepted',
      ),
    ).resolves.toBeUndefined();
    await expect(store.listAttempts('delivery-1')).resolves.toMatchObject([
      { status: 'unknown' },
    ]);
  });

  it('atomically returns the original notification for the same idempotency key', async () => {
    const first = withIdempotency(createBundle(), 'won:42:user-7', 'v1:same');
    const repeated = withIdempotency(
      {
        ...createBundle(),
        log: { ...createBundle().log, id: 'notification-2' },
        deliveries: [
          {
            ...createBundle().deliveries[0]!,
            id: 'delivery-2',
            notificationId: 'notification-2',
          },
        ],
      },
      'won:42:user-7',
      'v1:same',
    );

    const results = await Promise.all([
      store.createOrGetByIdempotency(first),
      store.createOrGetByIdempotency(repeated),
    ]);
    expect(results.map((result) => result.outcome).sort()).toEqual([
      'created',
      'existing',
    ]);
    expect(results[0]?.bundle.log.id).toBe(results[1]?.bundle.log.id);
    const notificationId = results[0]!.bundle.log.id;
    await expect(
      store.getLogByIdempotencyKey('won:42:user-7'),
    ).resolves.toMatchObject({ id: notificationId });
    const unusedNotificationId =
      notificationId === 'notification-1' ? 'notification-2' : 'notification-1';
    await expect(store.listDeliveries(unusedNotificationId)).resolves.toEqual(
      [],
    );
  });

  it('reports an idempotency conflict for a different fingerprint', async () => {
    await store.createOrGetByIdempotency(
      withIdempotency(createBundle(), 'won:42:user-7', 'v1:first'),
    );

    await expect(
      store.createOrGetByIdempotency(
        withIdempotency(createBundle(), 'won:42:user-7', 'v1:different'),
      ),
    ).resolves.toMatchObject({ outcome: 'conflict' });
  });

  it('moves a terminal failed Delivery to retrying with an auditable retry resolution', async () => {
    await store.create(createBundle());
    const claimed = await store.claimDelivery(
      'delivery-1',
      'lease-1',
      '2026-08-24T00:01:00.000Z',
    );
    const attempt = createAttempt();
    const started = await store.startAttempt(
      {
        ...claimed!,
        providerIdempotency: {
          startedAt: '2026-08-24T00:00:01.000Z',
          expiresAt: '2026-08-25T00:00:01.000Z',
        },
      },
      attempt,
      '2026-08-24T00:01:00.000Z',
    );
    await store.finishAttemptAndDelivery(
      {
        ...attempt,
        status: 'failed',
        finishedAt: '2026-08-24T00:00:02.000Z',
      },
      started!,
      'failed',
      { message: 'response lost' },
    );

    const resolution = {
      type: 'terminal_failure' as const,
      reason: 'Provider has recovered.',
      requestedAt: '2026-08-24T00:03:00.000Z',
    };
    await expect(
      store.retryDelivery('delivery-1', resolution),
    ).resolves.toMatchObject({
      status: 'retrying',
      retryResolution: { type: 'terminal_failure' },
      lastError: undefined,
      providerIdempotency: undefined,
    });
    await expect(store.listRetryAudits('delivery-1')).resolves.toMatchObject([
      {
        deliveryId: 'delivery-1',
        resolution,
        providerIdempotency: {
          startedAt: '2026-08-24T00:00:01.000Z',
          expiresAt: '2026-08-25T00:00:01.000Z',
        },
      },
    ]);

    const retryClaim = await store.claimDelivery(
      'delivery-1',
      'lease-2',
      '2026-09-01T00:04:00.000Z',
    );
    const retryAttempt: NotificationAttemptRecord = {
      ...createAttempt(),
      id: 'attempt-2',
      sequence: 2,
      retryResolution: resolution,
    };
    const retryStarted = await store.startAttempt(
      { ...retryClaim!, retryResolution: resolution },
      retryAttempt,
      '2026-09-01T00:04:00.000Z',
    );
    expect(retryStarted).toMatchObject({
      status: 'submitting',
      retryResolution: resolution,
    });
    await expect(store.listRetryAudits('delivery-1')).resolves.toMatchObject([
      { resolution },
    ]);
    await expect(store.listAttempts('delivery-1')).resolves.toMatchObject([
      { sequence: 1, retryResolution: undefined },
      { sequence: 2, retryResolution: resolution },
    ]);
  });
});

function withIdempotency(
  bundle: NotificationLogBundle,
  idempotencyKey: string,
  requestFingerprint: string,
): NotificationLogBundle {
  return {
    ...bundle,
    log: { ...bundle.log, idempotencyKey, requestFingerprint },
  };
}

function createBundle(): NotificationLogBundle {
  const createdAt = '2026-08-24T00:00:00.000Z';
  const delivery: NotificationDeliveryRecord = {
    id: 'delivery-1',
    notificationId: 'notification-1',
    channelName: 'email',
    channelType: 'email',
    recipientSnapshot: { address: 'test@example.com' },
    messageSnapshot: { subject: 'Hello' },
    providerType: 'fake',
    attemptCount: 0,
    status: 'pending',
    createdAt,
    updatedAt: createdAt,
  };
  return {
    log: {
      id: 'notification-1',
      sourceType: 'test',
      messageSnapshot: { email: { subject: 'Hello' } },
      status: 'pending',
      createdAt,
      updatedAt: createdAt,
    },
    deliveries: [delivery],
  };
}

function createAttempt(): NotificationAttemptRecord {
  return {
    id: 'attempt-1',
    deliveryId: 'delivery-1',
    sequence: 1,
    providerType: 'fake',
    status: 'submitting',
    startedAt: '2026-08-24T00:00:01.000Z',
  };
}
