import { DatabaseNotificationTemplateStore } from '@nocobase/notification';
import type { DatabaseManager } from '@nocobase/db';
import { type TestDatabase } from '@nocobase/app-testing/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createLogger } from '@nocobase/logging';

import { ChannelManager } from '@nocobase/notification';
import { NotificationLogs } from '@nocobase/notification';

import {
  DatabaseNotificationDeliveryStore,
  type NotificationAttemptRecord,
  type NotificationDeliveryRecord,
  type NotificationErrorRecord,
  type NotificationLogBundle,
} from '@nocobase/notification';
import { createNotificationTestDatabase } from './helpers/database.js';

describe('DatabaseNotificationDeliveryStore', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;
  let store: DatabaseNotificationDeliveryStore;

  beforeEach(async () => {
    testDatabase = await createNotificationTestDatabase();
    database = testDatabase.database;
    store = new DatabaseNotificationDeliveryStore(database);
  });

  afterEach(async () => {
    await testDatabase.destroy();
  });

  it('remembers a physical template table but still propagates query errors', async () => {
    await database.collections().getPhysical('notificationTemplates');
    vi.spyOn(database, 'query').mockImplementation(() => {
      throw new Error('query failed');
    });
    const collections = database.collections();
    const inspect = vi
      .spyOn(collections, 'getPhysical')
      .mockResolvedValue({} as never);
    const templates = new DatabaseNotificationTemplateStore(database);
    const request = { templateId: 'task', channelType: '*', locale: 'en-US' };
    for (let i = 0; i < 2; i++)
      await expect(templates.get(request)).rejects.toThrow();
    expect(inspect).toHaveBeenCalledOnce();
  });
  it('falls back only when the template table is absent', async () => {
    const templates = new DatabaseNotificationTemplateStore(database);
    const key = { templateId: 'task', channelType: '*', locale: 'en-US' };
    vi.spyOn(database.collections(), 'getPhysical').mockResolvedValueOnce(
      undefined,
    );
    expect(await templates.get(key)).toBeUndefined();
    vi.spyOn(database.collections(), 'getPhysical').mockResolvedValueOnce(
      undefined,
    );
    expect(await templates.list('task')).toEqual([]);
    const error = new Error('schema unavailable');
    vi.spyOn(database.collections(), 'getPhysical').mockRejectedValueOnce(
      error,
    );
    await expect(templates.get(key)).rejects.toBe(error);
  });
  it('stores one revision per template, locale and channel and rejects stale saves after reset', async () => {
    const templates = new DatabaseNotificationTemplateStore(database);
    const key = { templateId: 'task', channelType: '*', locale: 'en-US' };
    const input = {
      expectedRevision: 0,
      title: 'Task',
      body: null,
      updatedById: 'editor',
    };
    expect(await templates.save(key, input)).toBe('saved');
    expect(await templates.save(key, input)).toBe('conflict');
    expect(
      await templates.save(key, { ...input, expectedRevision: 1, title: null }),
    ).toBe('saved');
    expect(await templates.get(key)).toMatchObject({
      revision: 2,
      title: null,
      body: null,
      updatedById: 'editor',
    });
    expect(await templates.save(key, { ...input, expectedRevision: 1 })).toBe(
      'conflict',
    );
  });
  it.each([
    ['a Date', new Date('2026-12-01T08:00:00Z')],
    ['ISO text', '2026-12-01T08:00:00.000Z'],
    ['text without a zone', '2026-12-01 08:00:00.000'],
    ['text with an offset', '2026-12-01 16:00:00+08:00'],
  ])(
    'reports the last change in ISO when the driver returns %s',
    async (_name, updatedAt) => {
      const query = {
        selectFrom: () => query,
        select: () => query,
        where: () => query,
        execute: async () => [
          {
            title: 'Task',
            body: null,
            revision: 1,
            updatedBy: null,
            updatedAt,
          },
        ],
      };
      vi.spyOn(database, 'query').mockReturnValue(query as never);
      const templates = new DatabaseNotificationTemplateStore(database);
      expect(
        await templates.get({
          templateId: 'task',
          channelType: '*',
          locale: 'en-US',
        }),
      ).toMatchObject({ updatedAt: '2026-12-01T08:00:00.000Z' });
    },
  );
  it('lists every edition of one template, including reset ones', async () => {
    const templates = new DatabaseNotificationTemplateStore(database);
    const key = { templateId: 'task', channelType: '*', locale: 'en-US' };
    const input = { expectedRevision: 0, title: 'Task', body: null };
    await templates.save(key, input);
    await templates.save({ ...key, channelType: 'email' }, input);
    await templates.save(
      { ...key, channelType: 'email' },
      { expectedRevision: 1, title: null, body: null },
    );
    await templates.save({ ...key, templateId: 'other' }, input);
    expect(await templates.listMany([])).toEqual([]);
    const all = await templates.listMany(['task', 'other']);
    expect(all.map((row) => row.templateId).sort()).toEqual([
      'other',
      'task',
      'task',
    ]);
    const rows = await templates.list('task');
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ...key, title: 'Task', revision: 1 }),
        expect.objectContaining({
          ...key,
          channelType: 'email',
          title: null,
          revision: 2,
        }),
      ]),
    );
  });
  it('prunes only older terminal dispatches, including empty ones', async () => {
    const bundle = createBundle();
    for (const status of [
      'pending',
      'retrying',
      'unknown',
      'preparing',
      'submitting',
      'failed',
      'accepted',
    ] as const) {
      await store.create({
        log: { ...bundle.log, id: status },
        deliveries: [
          {
            ...bundle.deliveries[0],
            notificationId: status,
            id: status,
            status,
          },
        ],
      });
    }
    await store.create({ ...bundle, deliveries: [] });
    const logs = new NotificationLogs(store);
    expect(
      (await logs.prune({ before: bundle.log.createdAt })).deletedDispatches,
    ).toBe(0);
    expect(await logs.prune({ before: '2027-01-01T00:00:00Z' })).toEqual({
      deletedDispatches: 3,
      deletedDeliveries: 2,
    });
    expect((await logs.list()).map((x) => x.id).sort()).toEqual([
      'pending',
      'preparing',
      'retrying',
      'submitting',
      'unknown',
    ]);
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
  it('lists the dispatches that skipped somebody, filtered and paged with their total', async () => {
    const base = createBundle().log;
    const skipped = [
      { userId: 'u1', channelType: 'email', reason: 'preference' },
    ] as const;
    for (const [id, log] of Object.entries({
      a: { skipped, kind: 'orders.ready', sourceLabel: 'PO-1' },
      b: { skipped, kind: 'orders.ready', sourceReferenceId: 'PO-1' },
      c: { skipped, kind: 'orders.late' },
      sent: { kind: 'orders.ready' },
    }))
      await store.createOrGetByIdempotency(
        withIdempotency(
          {
            log: {
              ...base,
              ...log,
              id,
              createdAt: `2026-08-2${id === 'a' ? 1 : 2}T00:00:00.000Z`,
            },
            deliveries: [],
          },
          id,
          id,
        ),
      );
    const ids = async (
      ...args: Parameters<typeof store.listDispatchLog>
    ): Promise<unknown> => {
      const { items, total } = await store.listDispatchLog(...args);
      return [items.map(({ id }) => id), total];
    };
    expect(await ids({ skipped: true }, 2)).toEqual([['c', 'b'], 3]);
    expect(await ids({ skipped: true }, 2, 2)).toEqual([['a'], 3]);
    expect(await ids({ skipped: true, kind: 'orders.ready' }, 5)).toEqual([
      ['b', 'a'],
      2,
    ]);
    expect(await ids({ search: 'PO-1' }, 5)).toEqual([['b', 'a'], 2]);
    expect(
      await ids({ skipped: true, to: '2026-08-22T00:00:00.000Z' }, 5),
    ).toEqual([['a'], 1]);
    expect(await ids({ from: '2026-08-22T00:00:00.000Z' }, 5)).toEqual([
      ['sent', 'c', 'b'],
      3,
    ]);
  });

  // Errors whose original text must never be stored or shown. `secrets` are the parts that would leak it.
  const unsafeErrors: readonly {
    readonly name: string;
    readonly error: NotificationErrorRecord;
    readonly shown: NotificationErrorRecord;
    readonly secrets: readonly string[];
  }[] = [
    {
      name: 'a credential holding a URL with several parameters',
      error: {
        code: 'WEBHOOK',
        category: 'provider',
        message:
          'Webhook failed: secretUrl=https://example.invalid/hook?ts=1&sign=SIGN-VALUE',
      },
      shown: {
        code: 'WEBHOOK',
        category: 'provider',
        message: 'Provider unavailable',
      },
      secrets: ['SIGN-VALUE', 'sign=', 'example.invalid'],
    },
    {
      name: 'a credential whose quote never closes',
      error: {
        code: 'WEBHOOK',
        message:
          'Webhook failed: POST https://example.invalid/hook?token="TOKEN-VALUE and the rest',
      },
      shown: { code: 'WEBHOOK', message: 'Delivery failed' },
      secrets: ['TOKEN-VALUE', 'token=', 'example.invalid'],
    },
    {
      name: 'a bare token and an address',
      error: {
        code: 'EAUTH',
        category: 'authentication',
        message: 'Login rejected for alice@example.com with sk_live_BARE-TOKEN',
      },
      shown: {
        code: 'EAUTH',
        category: 'authentication',
        message: 'Authentication failed',
      },
      secrets: ['BARE-TOKEN', 'alice'],
    },
    {
      name: 'a code that is not an identifier and an unknown category',
      error: {
        code: 'token=CODE-SECRET&next=/hook?a=1',
        category: 'leaked' as NotificationErrorRecord['category'],
        message: 'CODE-SECRET',
      },
      shown: {
        code: 'DELIVERY_FAILED',
        category: 'unknown',
        message: 'Delivery failed',
      },
      secrets: ['CODE-SECRET', 'token='],
    },
    {
      name: 'a code too long for an identifier',
      error: {
        code: `E${'X'.repeat(64)}`,
        category: 'timeout',
        message: 'TIMEOUT-DETAIL',
      },
      shown: {
        code: 'DELIVERY_FAILED',
        category: 'timeout',
        message: 'Request timed out',
      },
      secrets: ['XXXX', 'TIMEOUT-DETAIL'],
    },
  ];

  it.each(unsafeErrors)(
    'keeps none of $name in the stored error, and shows none of it from an error stored by an earlier release',
    async ({ error, shown, secrets }) => {
      const expectNoSecret = (value: unknown): void => {
        const text = JSON.stringify(value);
        for (const secret of secrets) expect(text).not.toContain(secret);
      };
      const readRows = async (): Promise<
        readonly [Record<string, unknown>, Record<string, unknown>]
      > => {
        const [delivery] = await database
          .query()
          .selectFrom('notificationDeliveries')
          .select(['lastError'])
          .where('id', '=', 'delivery-1')
          .execute();
        const [attempt] = await database
          .query()
          .selectFrom('notificationDeliveryAttempts')
          .select(['errorCode', 'errorCategory', 'errorMessage'])
          .where('id', '=', 'attempt-1')
          .execute();
        return [delivery, attempt];
      };

      // A delivery stored already failed, as the manager records a recipient it could not reach.
      const bundle = createBundle();
      await store.create({
        ...bundle,
        deliveries: [
          { ...bundle.deliveries[0], status: 'failed', lastError: error },
        ],
      });
      const [created] = await readRows();
      expect(JSON.parse(String(created.lastError))).toEqual(shown);
      expectNoSecret(created);

      // A provider failure recorded on the attempt and the delivery.
      await database
        .query()
        .updateTable('notificationDeliveries')
        .set({ status: 'pending', lastError: null })
        .where('id', '=', 'delivery-1')
        .execute();
      const claimed = await store.claimDelivery(
        'delivery-1',
        'lease-1',
        '2026-08-24T00:01:00.000Z',
      );
      const started = await store.startAttempt(
        claimed!,
        createAttempt(),
        '2026-08-24T00:01:00.000Z',
      );
      await store.finishAttemptAndDelivery(
        {
          ...createAttempt(),
          status: 'failed',
          finishedAt: '2026-08-24T00:00:02.000Z',
          error,
        },
        started!,
        'failed',
        error,
      );
      const [delivery, attempt] = await readRows();
      expect(JSON.parse(String(delivery.lastError))).toEqual(shown);
      expect(attempt).toEqual({
        errorCode: shown.code ?? null,
        errorCategory: shown.category ?? null,
        errorMessage: shown.message,
      });
      expectNoSecret([delivery, attempt]);

      // The same error as an earlier release stored it, unsanitized.
      await database
        .query()
        .updateTable('notificationDeliveries')
        .set({ lastError: JSON.stringify(error) })
        .where('id', '=', 'delivery-1')
        .execute();
      await database
        .query()
        .updateTable('notificationDeliveryAttempts')
        .set({
          errorCode: error.code ?? null,
          errorCategory: error.category ?? null,
          errorMessage: error.message,
        })
        .where('id', '=', 'attempt-1')
        .execute();
      const details = await new NotificationLogs(store).getDelivery(
        'delivery-1',
      );
      expect(details?.delivery.lastError).toEqual(shown);
      expect(details?.attempts.map((item) => item.error)).toEqual([shown]);
      expectNoSecret(details);
    },
  );

  it('shows the text of an error the service records itself, such as an interrupted worker', async () => {
    await store.create(createBundle());
    await database
      .query()
      .updateTable('notificationDeliveries')
      .set({
        status: 'unknown',
        lastError: JSON.stringify({
          code: 'LEASE_EXPIRED',
          message: 'Provider result is unknown after worker interruption.',
        }),
      })
      .where('id', '=', 'delivery-1')
      .execute();
    const details = await new NotificationLogs(store).getDelivery('delivery-1');
    expect(details?.delivery.lastError).toEqual({
      code: 'LEASE_EXPIRED',
      message: 'Provider result is unknown after worker interruption',
    });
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
      instanceStore: DatabaseNotificationDeliveryStore,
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
    const a = instance('a', new DatabaseNotificationDeliveryStore(databaseA));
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
    expect(deliveriesOf).toHaveBeenCalledTimes(1);
    expect(attemptsOf).toHaveBeenCalledTimes(1);
    expect(auditsOf).toHaveBeenCalledTimes(1);
    const logs = new NotificationLogs(store);
    deliveriesOf.mockClear();
    expect((await logs.listDispatchLog({}, 10)).items).toMatchObject(details);
    expect(deliveriesOf).toHaveBeenCalledTimes(1);
    deliveriesOf.mockClear();
    expect((await logs.listDispatches({ limit: 10 })).items).toEqual(details);
    expect(deliveriesOf).toHaveBeenCalledTimes(1);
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
      messageSnapshot: { email: {} },
    });
    await expect(store.getDelivery('delivery-1')).resolves.toMatchObject({
      recipientSnapshot: {},
      messageSnapshot: {},
    });
    expect(
      await store.pruneExpired({ before: '2027-01-01T00:00:00Z' }),
    ).toEqual({ deletedDispatches: 1, deletedDeliveries: 1 });
    expect(await store.listAttempts('delivery-1')).toEqual([]);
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
