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
import { vi } from 'vitest';

vi.mock('redis', () => ({ createClient: vi.fn() }));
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
    vi.resetAllMocks();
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
      manager.createCache({ name: 'b', prefix: 'b', url: 'redis://default', pingInterval: 30_000 }),
      manager.createCounter({ name: 'counter', prefix: 'c' }),
      manager.createCounter({ name: 'plain' }),
      manager.createBloomFilter({ shouldCloneBeforeSet: false }),
      ...Array.from({ length: 10 }, () => manager.createCache({ name: 'same', prefix: 'same' })),
    ]);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith(expect.objectContaining({ pingInterval: 30_000 }));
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

  it('honors a registered Redis factory and closes replaced custom stores', async () => {
    const client = new EventEmitter();
    const factory = vi.fn(() => Object.assign(memoryStore(), { client }));
    const close = vi.fn();
    manager.registerStore({ name: 'redis', store: factory, close });
    await Promise.all(['a', 'b'].map((name) => manager.createCache({ name, prefix: name })));
    expect(factory).toHaveBeenCalledTimes(1);
    client.emit('error', new Error('custom'));
    expect(logger.error).toHaveBeenCalledTimes(1);
    await manager.createCache({ name: 'a', ttl: 15 });
    await manager.createCache({ name: 'a', ttl: 20 });
    expect(close).toHaveBeenCalledTimes(1);
    await manager.close();
    expect(close).toHaveBeenCalledTimes(3);
    expect(createClient).not.toHaveBeenCalled();
  });
});
