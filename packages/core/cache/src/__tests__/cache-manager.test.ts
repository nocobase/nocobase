/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { EventEmitter } from 'events';
import { createClient, RedisClientType } from 'redis';
import { memoryStore } from 'cache-manager';
import { redisInsStore, RedisStore } from 'cache-manager-redis-yet';
import { vi } from 'vitest';

vi.mock('redis', () => ({ createClient: vi.fn() }));
vi.mock('cache-manager-redis-yet', async (importOriginal) => {
  const adapter = await importOriginal<typeof import('cache-manager-redis-yet')>();
  return { ...adapter, redisInsStore: vi.fn(adapter.redisInsStore) };
});
import { Cache } from '../cache';
import { CacheManager } from '../cache-manager';

describe('cache-manager', () => {
  let cacheManager: CacheManager;

  beforeEach(() => {
    cacheManager = new CacheManager();
  });

  afterEach(() => {
    cacheManager = null;
  });

  it('create with default config', async () => {
    cacheManager.registerStore({ name: 'memory', store: 'memory' });
    const cache = await cacheManager.createCache({ name: 'test', store: 'memory' });
    expect(cache).toBeDefined();
    expect(cache.name).toBe('test');
    expect(cacheManager.caches.has('test')).toBeTruthy();
  });

  it('create with custom config', async () => {
    cacheManager.registerStore({ name: 'memory', store: 'memory' });
    const cache = (await cacheManager.createCache({ name: 'test', store: 'memory', ttl: 100 })) as Cache;
    expect(cache).toBeDefined();
    expect(cache.name).toBe('test');
    expect(cacheManager.caches.has('test')).toBeTruthy();
  });

  it('keeps memory caches isolated', async () => {
    const [first, second] = await Promise.all(['first', 'second'].map((name) => cacheManager.createCache({ name })));
    await first.set('k', 1);
    await second.set('k', 2);
    await first.reset();
    expect(await second.get('k')).toBe(2);
  });

  it('should close store', async () => {
    const close = vi.fn();
    cacheManager.registerStore({
      name: 'memory',
      store: 'memory',
      close,
    });
    await cacheManager.createCache({ name: 'test', store: 'memory' });
    await cacheManager.close();
    expect(close).toBeCalled();
  });

  it('passes the original options to custom factories and isolates prefixed stores', async () => {
    cacheManager = new CacheManager({ prefix: 'app' });
    const factory = vi.fn(() => memoryStore());
    cacheManager.registerStore({ name: 'custom', store: factory, ttl: 1000 });
    const create = (name: string, options: Record<string, unknown> = {}) =>
      cacheManager.createCache({ name, store: 'custom', ...options });
    const a = await create('a', { prefix: 'one' });
    const b = await create('b', { prefix: 'two' });
    await b.set('key', 42);
    await a.reset();
    expect(await b.get('key')).toBe(42);
    expect(b.key('key')).toBe('app:two:key');
    const shared = await create('no-options');
    expect((await create('shared')).store).toBe(shared.store);
    await create('explicit-undefined', { prefix: undefined, ttl: undefined });
    expect(factory.mock.calls).toStrictEqual([
      [{ ttl: 1000, prefix: 'one' }],
      [{ ttl: 1000, prefix: 'two' }],
      [{ ttl: 1000 }],
      [{ ttl: undefined, prefix: undefined }],
    ]);
  });

  it('lets concurrent custom factories finish independently for the same name', async () => {
    let finishFirst: () => void;
    const firstReady = new Promise<void>((resolve) => {
      finishFirst = resolve;
    });
    const factory = vi
      .fn(async () => memoryStore())
      .mockImplementationOnce(async () => {
        await firstReady;
        return memoryStore();
      });
    cacheManager.registerStore({ name: 'custom', store: factory });
    const options = { name: 'same', store: 'custom', prefix: 'one' };
    const first = cacheManager.createCache(options);
    const second = cacheManager.createCache(options);
    try {
      await vi.waitFor(() => expect(factory).toHaveBeenCalledTimes(2));
      expect(await second).toBe(cacheManager.getCache(options.name));
    } finally {
      finishFirst();
    }
    expect(await first).toBe(cacheManager.getCache(options.name));
    expect((await first).store).not.toBe((await second).store);
  });

  it('flushes each custom cache even when stores expose the same Redis client', async () => {
    const client = new EventEmitter();
    const reset = vi.fn();
    const factory = ({ prefix = 'shared' }) => ({
      ...memoryStore(),
      name: 'redis',
      client,
      reset: () => reset(prefix),
    });
    cacheManager.registerStore({ name: 'custom', store: factory });
    await cacheManager.createCache({ name: 'a', store: 'custom', prefix: 'one' });
    await cacheManager.createCache({ name: 'b', store: 'custom', prefix: 'two' });
    await cacheManager.createCache({ name: 'c', store: 'custom' });
    await cacheManager.createCache({ name: 'd', store: 'custom' });
    await cacheManager.flushAll();
    expect(reset.mock.calls).toEqual([['one'], ['two'], ['shared'], ['shared']]);
  });

  it('finishes all close hooks and clears stored caches before propagating a custom error', async () => {
    const error = new Error('custom close failed');
    const close = vi.fn().mockRejectedValueOnce(error);
    let finish: () => void;
    const otherClose = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    cacheManager.registerStore({ name: 'custom', store: () => memoryStore(), close });
    cacheManager.registerStore({ name: 'other', store: () => memoryStore(), close: otherClose });
    const previous = await cacheManager.createCache({ name: 'a', store: 'custom' });
    const opening = cacheManager.createCache({ name: 'b', store: 'other', prefix: 'b' });
    const settled = vi.fn();
    const closing = expect(cacheManager.close().finally(settled)).rejects.toBe(error);
    await opening;
    await vi.waitFor(() => expect(otherClose).toHaveBeenCalledOnce());
    expect(settled).not.toHaveBeenCalled();
    finish();
    await closing;
    expect(() => cacheManager.getCache('a')).toThrow();
    await cacheManager.close();
    expect(close).toHaveBeenCalledOnce();
    expect(otherClose).toHaveBeenCalledOnce();
    expect((await cacheManager.createCache({ name: 'a', store: 'custom' })).store).not.toBe(previous.store);
    await cacheManager.close();
  });
});

describe('Redis cache connections', () => {
  function mockClient() {
    const client = Object.assign(new EventEmitter(), {
      isOpen: true,
      isReady: true,
      connect: vi.fn(async () => {
        expect(client.listenerCount('error')).toBeGreaterThan(0);
      }),
      set: vi.fn(),
      flushDb: vi.fn(),
      quit: vi.fn(),
      disconnect: vi.fn(),
    });
    vi.mocked(createClient).mockReturnValueOnce(client as unknown as RedisClientType);
    return client;
  }

  const logger = { error: vi.fn(), warn: vi.fn() };
  let manager: CacheManager;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createClient).mockReset();
    manager = new CacheManager({
      defaultStore: 'redis',
      stores: { redis: { url: 'redis://default', ttl: 1234 } },
      prefix: 'app',
      logger,
    });
  });

  afterEach(async () => {
    await manager.close();
  });

  it('shares one connection across concurrent caches, counters and bloom filters', async () => {
    const client = mockClient();
    const [a, b] = await Promise.all([
      manager.createCache({ name: 'a', prefix: 'a' }),
      manager.createCache({
        name: 'b',
        prefix: 'b',
        url: 'redis://default',
        pingInterval: 30_000,
        metadata: 'ignored',
      }),
      manager.createCounter({ name: 'counter', prefix: 'c' }),
      manager.createCounter({ name: 'plain' }),
      manager.createBloomFilter({ shouldCloneBeforeSet: false }),
      ...Array.from({ length: 10 }, () => manager.createCache({ name: 'same', prefix: 'same' })),
    ]);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith(expect.objectContaining({ pingInterval: 30_000 }));
    expect(createClient).not.toHaveBeenCalledWith(expect.objectContaining({ metadata: expect.anything() }));
    expect(a.store).toBe(b.store);
    await a.set('k', 1);
    await b.set('k', 2);
    expect(client.set.mock.calls).toEqual([
      ['app:a:k', '1', { PX: 1234 }],
      ['app:b:k', '2', { PX: 1234 }],
    ]);
    for (const err of [new Error('ETIMEDOUT'), new Error('Socket closed unexpectedly')]) {
      client.emit('error', err);
      expect(logger.error).toHaveBeenCalledWith(expect.stringContaining(err.message), { err, store: 'redis' });
    }
    const short = await manager.createCache({ name: 'short', ttl: 5000, isCacheable: () => true });
    await short.set('empty', null);
    expect(client.set).toHaveBeenLastCalledWith('app:empty', 'null', { PX: 5000 });
    expect(createClient).toHaveBeenCalledTimes(1);
    await manager.flushAll();
    expect(client.flushDb).toHaveBeenCalledTimes(1);
    await Promise.all([manager.close(), manager.close()]);
    expect(client.quit).toHaveBeenCalledTimes(1);
    expect(manager.caches.size).toBe(0);
  });

  it('retires replaced connections and keeps the default connection independent of cache names', async () => {
    const shared = mockClient();
    const first = mockClient();
    const second = mockClient();
    await manager.createCache({ name: 'app' });
    const opts = { name: 'redis', url: 'redis://other', socket: { reconnectStrategy: false }, pingInterval: 0 };
    await manager.createCache(opts);
    await manager.createCache({ ...opts, ttl: 30 });
    expect(createClient).toHaveBeenCalledTimes(2);
    expect(createClient).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: opts.url,
        pingInterval: 0,
      }),
    );
    const strategy = vi.mocked(createClient).mock.lastCall[0].socket.reconnectStrategy;
    expect(typeof strategy === 'function' && strategy(10, new Error('disconnect'))).toBe(false);
    await manager.createCache({ name: 'redis', database: 2 });
    expect(first.quit).toHaveBeenCalledTimes(1);
    await manager.createCache({ name: 'redis' });
    expect(second.quit).toHaveBeenCalledTimes(1);
    expect(shared.quit).not.toHaveBeenCalled();
    shared.quit.mockRejectedValueOnce(new Error('closed during quit'));
    await manager.close();
    expect(shared.disconnect).toHaveBeenCalledTimes(1);
  });

  it('keeps default factories and close hooks when given undefined store options', async () => {
    const client = mockClient();
    manager = new CacheManager({
      defaultStore: 'redis',
      stores: { redis: { store: undefined, close: undefined, url: 'redis://configured', clientInfoTag: 'cache' } },
      logger,
    });
    const cache = await manager.createCache({ name: 'app' });
    await cache.set('k', 1);
    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'redis://configured', clientInfoTag: 'cache' }),
    );
    client.quit.mockImplementationOnce(async () => {
      client.isOpen = false;
      throw new Error('already closed');
    });
    await manager.close();
    expect(client.quit).toHaveBeenCalledTimes(1);
    expect(client.disconnect).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it('closes only the new dedicated connection when wrapping fails and preserves the previous cache', async () => {
    const previous = mockClient();
    const failed = mockClient();
    const opts = { name: 'other', database: 1, ttl: 100 };
    const original = await manager.createCache(opts);
    expect(redisInsStore).toHaveBeenCalledTimes(1);
    const failWrap = () => {
      throw new Error('wrap failed');
    };
    vi.mocked(redisInsStore).mockImplementationOnce(failWrap);
    await expect(manager.createCache({ ...opts, database: 2 })).rejects.toThrow('wrap failed');
    expect(failed.quit).toHaveBeenCalledTimes(1);
    expect(manager.getCache(opts.name)).toBe(original);
    vi.mocked(redisInsStore).mockImplementationOnce(failWrap);
    await expect(manager.createCache({ ...opts, ttl: 200 })).rejects.toThrow('wrap failed');
    expect(previous.quit).not.toHaveBeenCalled();
    await original.set('k', 1);
    expect(previous.set).toHaveBeenCalledWith('app:k', '1', { PX: 100 });
    const next = mockClient();
    await manager.createCache({ ...opts, database: 2 });
    expect(previous.quit).toHaveBeenCalledTimes(1);
    await manager.close();
    expect(next.quit).toHaveBeenCalledTimes(1);
    expect(failed.quit).toHaveBeenCalledTimes(1);
  });

  it('retries a failed default wrapper on the existing shared connection', async () => {
    const client = mockClient();
    const close = vi.fn(async (store: RedisStore) => {
      await store.client.quit();
    });
    manager = new CacheManager({ defaultStore: 'redis', stores: { redis: { close } }, logger });
    const short = await manager.createCache({ name: 'short', ttl: 5 });
    expect(redisInsStore).toHaveBeenCalledTimes(1);
    vi.mocked(redisInsStore).mockImplementationOnce(() => {
      throw new Error('wrap failed');
    });
    await expect(manager.createCache({ name: 'normal' })).rejects.toThrow('wrap failed');
    const [a, b] = await Promise.all(['normal', 'another'].map((name) => manager.createCache({ name })));
    expect(a.store).toBe(b.store);
    expect(redisInsStore).toHaveBeenCalledTimes(3);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(client.quit).not.toHaveBeenCalled();
    await manager.close();
    expect(close).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledWith(short.store.store);
    expect(client.quit).toHaveBeenCalledTimes(1);
  });

  it('flushes only stores used by currently registered caches', async () => {
    const original = mockClient();
    const replacement = mockClient();
    await manager.createCache({ name: 'only' });
    await manager.createCache({ name: 'only', database: 2 });
    await manager.flushAll();
    expect(original.flushDb).not.toHaveBeenCalled();
    expect(replacement.flushDb).toHaveBeenCalledTimes(1);
  });

  it('keeps clients owned by separate managers independent', async () => {
    const first = mockClient();
    const second = mockClient();
    const other = new CacheManager({ defaultStore: 'redis', logger });
    try {
      await Promise.all([manager.createCache({ name: 'app' }), other.createCache({ name: 'app' })]);
      await manager.close();
      expect(first.quit).toHaveBeenCalledTimes(1);
      expect(second.quit).not.toHaveBeenCalled();
      await other.getCache('app').set('k', 1);
      expect(second.set).toHaveBeenCalledWith('k', '1');
    } finally {
      await other.close();
    }
  });

  it('cleans up a failed connection and allows a retry', async () => {
    const failed = mockClient();
    failed.connect.mockRejectedValueOnce(new Error('refused'));
    failed.disconnect.mockRejectedValueOnce(new Error('already closed'));
    await expect(manager.createCache({ name: 'retry' })).rejects.toThrow('refused');
    expect(failed.disconnect).toHaveBeenCalledTimes(1);
    const next = mockClient();
    await manager.createCache({ name: 'retry' });
    expect(next.connect).toHaveBeenCalledTimes(1);
  });

  it('stops reconnecting an unavailable client during shutdown', async () => {
    const client = mockClient();
    let failConnect: (err: Error) => void;
    client.connect.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          failConnect = reject;
        }),
    );
    const opening = manager.createCache({ name: 'app' });
    await Promise.resolve();
    const strategy = vi.mocked(createClient).mock.lastCall[0].socket.reconnectStrategy;
    const failure = new Error('refused');
    expect(typeof strategy === 'function' && strategy(100, failure)).toBe(3000);
    const closing = manager.close();
    expect(typeof strategy === 'function' && strategy(100, failure)).toBe(false);
    failConnect(failure);
    await expect(opening).rejects.toThrow('refused');
    await closing;
    expect(client.disconnect).toHaveBeenCalledTimes(1);
    expect(manager.caches.size).toBe(0);
  });

  it('logs a default Redis shutdown failure and propagates a user-supplied Redis close error', async () => {
    const failed = mockClient();
    failed.isReady = false;
    const error = new Error('disconnect failed');
    failed.disconnect.mockRejectedValueOnce(error);
    await manager.createCache({ name: 'app' });
    await manager.close();
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ err: error }));

    const customError = new Error('custom Redis close failed');
    const close = vi.fn().mockRejectedValueOnce(customError);
    manager = new CacheManager({ defaultStore: 'redis', stores: { redis: { close } }, logger });
    mockClient();
    const app = await manager.createCache({ name: 'app' });
    await expect(manager.close()).rejects.toBe(customError);
    expect(close).toHaveBeenCalledWith(app.store.store);
    expect(manager.caches.size).toBe(0);
  });

  it('honors a registered Redis factory and keeps replaced custom stores usable', async () => {
    const client = new EventEmitter();
    const factory = vi.fn(() => Object.assign(memoryStore(), { client }));
    const close = vi.fn();
    manager.registerStore({ name: 'redis', store: factory, close });
    const [a, b] = await Promise.all(['a', 'b'].map((name) => manager.createCache({ name, prefix: name })));
    expect(factory.mock.calls).toEqual([[{ prefix: 'a' }], [{ prefix: 'b' }]]);
    client.emit('error', new Error('custom'));
    expect(logger.error).toHaveBeenCalledTimes(1);
    await manager.createCache({ name: 'a', ttl: 15 });
    const current = await manager.createCache({ name: 'a', ttl: 20 });
    expect(close).not.toHaveBeenCalled();
    await a.set('k', 1);
    expect(await a.get('k')).toBe(1);
    await manager.close();
    expect(close).toHaveBeenCalledTimes(2);
    expect(close).toHaveBeenCalledWith(current.store.store);
    expect(close).toHaveBeenCalledWith(b.store.store);
    expect(createClient).not.toHaveBeenCalled();
  });
});
