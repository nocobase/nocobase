/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FactoryStore, MemoryConfig, Store, caching, Cache as BasicCache } from 'cache-manager';
import { Cache } from './cache';
import lodash from 'lodash';
import { RedisStore, redisStore } from 'cache-manager-redis-yet';
import { EventEmitter } from 'events';
import {
  CacheLogger,
  closeRedisClient,
  logRedisError,
  openRedisClient,
  RedisConnection,
  splitRedisOptions,
  wrapRedisStore,
} from './redis-store';
import { MemoryBloomFilter } from './bloom-filter/memory-bloom-filter';
import { BloomFilter } from './bloom-filter';
import { RedisBloomFilter } from './bloom-filter/redis-bloom-filter';
import { Counter, MemoryCounter, RedisCounter, LockCounter } from './counter';
import { LockManager } from '@nocobase/lock-manager';

type StoreOptions = {
  store?: 'memory' | FactoryStore<Store, any>;
  close?: (store: Store) => Promise<void>;
  // global config
  [key: string]: any;
};

type CacheOptions = { name: string; prefix?: string; store?: string; [key: string]: any };

type RedisStoreEntry = {
  definition: StoreOptions;
  clientOptions?: ReturnType<typeof splitRedisOptions>['client'];
  ready: Promise<RedisConnection>;
};

type PendingCache = {
  options: CacheOptions;
  definition: StoreOptions;
  ready: Promise<Cache>;
};

export type CacheManagerOptions = Partial<{
  defaultStore: string;
  logger: CacheLogger;
  stores: {
    [storeType: string]: StoreOptions;
  };
  prefix: string;
}>;

export class CacheManager {
  defaultStore: string;
  prefix?: string;
  private logger: CacheLogger;
  private sharedRedisStores = new Map<StoreOptions, RedisStoreEntry>();
  private namedRedisStores = new Map<string, RedisStoreEntry>();
  private redisClients = new WeakMap<BasicCache, RedisStore['client']>();
  private customStores = new Map<string, { store: BasicCache; close?: StoreOptions['close'] }>();
  private pending = new Map<string, Set<PendingCache>>();
  private closing?: Promise<void>;
  /**
   * @internal
   */
  storeTypes = new Map<string, StoreOptions>();
  /**
   * @internal
   */
  caches = new Map<string, Cache>();

  constructor(options?: CacheManagerOptions) {
    this.logger = options?.logger ?? { error: console.error, warn: console.warn };
    this.defaultStore = options?.defaultStore ?? 'memory';
    this.prefix = options?.prefix;
    const stores: Record<string, StoreOptions> = {
      memory: { store: 'memory', max: 2000 },
      redis: {
        store: redisStore,
        close: (redis: RedisStore) => this.closeDefaultRedisClient(redis.client),
      },
    };
    for (const [name, config] of Object.entries(options?.stores ?? {})) {
      stores[name] = { ...stores[name], ...lodash.omitBy(config, lodash.isUndefined) };
    }
    for (const [name, definition] of Object.entries(stores)) {
      this.storeTypes.set(name, definition);
    }
  }

  registerStore(options: { name: string } & StoreOptions) {
    const { name, ...rest } = options;
    this.storeTypes.set(name, rest);
  }

  async createCache(options: CacheOptions): Promise<Cache> {
    if (this.closing) {
      throw new Error('Cache manager is closing');
    }
    const { name, store = this.defaultStore } = options;
    const definition = this.storeTypes.get(store);
    if (!definition) {
      throw new Error(`Create cache failed, store type [${store}] is unavailable or not registered`);
    }
    const pending = this.pending.get(name) ?? new Set<PendingCache>();
    const previous = Array.from(pending);
    const last = lodash.last(previous);
    const redis = definition.store === redisStore;
    const resolvedOptions = { ...options, store };
    if (redis && last?.definition === definition && lodash.isEqual(resolvedOptions, last.options)) {
      return last.ready;
    }
    // Order replacements involving a managed Redis client. Custom factories can run concurrently.
    const waitFor = redis ? previous : previous.filter((request) => request.definition.store === redisStore);
    const ready = Promise.allSettled(waitFor.map((request) => request.ready)).then(() => {
      if (redis && this.closing) {
        throw new Error('Cache manager is closing');
      }
      return this.initializeCache(resolvedOptions, definition);
    });
    const request = { options: resolvedOptions, definition, ready };
    pending.add(request);
    this.pending.set(name, pending);
    try {
      return await ready;
    } finally {
      pending.delete(request);
      if (!pending.size) {
        this.pending.delete(name);
      }
    }
  }

  private async initializeCache(
    { name, store, ...rawConfig }: CacheOptions & { store: string },
    definition: StoreOptions,
  ) {
    const { store: factory, close, ...defaults } = definition;
    if (factory !== redisStore) {
      const shared = store !== 'memory' && lodash.isEmpty(rawConfig);
      const key = shared ? store : name;
      let entry = shared && this.customStores.get(key);
      if (!entry) {
        const cache = await this.openCustomStore(factory, { ...defaults, ...rawConfig }, store);
        entry = { store: cache, close };
        this.customStores.set(key, entry);
      }
      return this.registerCache(name, rawConfig.prefix, entry.store);
    }

    const overrides = lodash.omitBy(rawConfig, lodash.isUndefined);
    const redis = splitRedisOptions({ ...defaults, ...overrides, socket: { ...defaults.socket, ...overrides.socket } });
    const redisDefaults = splitRedisOptions(defaults);
    const shared = lodash.isEqual(redis.client, redisDefaults.client);
    const label = shared ? store : name;
    const open = async (): Promise<RedisConnection> => ({
      client: await openRedisClient(redis.client, label, this.logger, () => Boolean(this.closing)),
    });
    const previous = this.namedRedisStores.get(name);
    let entry: RedisStoreEntry;
    if (shared) {
      entry = this.getSharedRedisStore(definition, open);
    } else if (previous?.definition === definition && lodash.isEqual(redis.client, previous.clientOptions)) {
      entry = previous;
    } else {
      entry = { definition, clientOptions: redis.client, ready: open() };
    }

    const connection = await entry.ready;
    let cacheStore: BasicCache;
    try {
      cacheStore = await wrapRedisStore(connection, redis.cache, lodash.isEqual(redis.cache, redisDefaults.cache));
    } catch (err) {
      if (!shared && entry !== previous) {
        await this.closeDefaultRedisClient(connection.client, name);
      }
      throw err;
    }
    this.redisClients.set(cacheStore, connection.client);
    return this.registerCache(name, rawConfig.prefix, cacheStore, shared ? undefined : entry);
  }

  private async registerCache(
    name: string,
    prefix: string | undefined,
    store: BasicCache,
    dedicated?: RedisStoreEntry,
  ) {
    const previous = this.namedRedisStores.get(name);
    if (dedicated) {
      this.namedRedisStores.set(name, dedicated);
    } else {
      this.namedRedisStores.delete(name);
    }
    const cache = new Cache({
      name,
      prefix: this.prefix ? (prefix ? `${this.prefix}:${prefix}` : this.prefix) : prefix,
      store,
    });
    this.caches.set(name, cache);
    if (previous && previous !== dedicated) {
      await this.closeRedisStore(previous);
    }
    return cache;
  }

  private getSharedRedisStore(definition: StoreOptions, open: () => Promise<RedisConnection>) {
    let entry = this.sharedRedisStores.get(definition);
    if (!entry) {
      const ready = open().catch((err) => {
        this.sharedRedisStores.delete(definition);
        throw err;
      });
      entry = { definition, ready };
      this.sharedRedisStores.set(definition, entry);
    }
    return entry;
  }

  private async openCustomStore(factory: StoreOptions['store'], config: Record<string, unknown>, type: string) {
    const cache =
      factory === 'memory' ? await caching('memory', config as MemoryConfig) : await caching(factory, config);
    if (type === 'redis') {
      const client = (cache.store as Partial<RedisStore>).client;
      if (client instanceof EventEmitter && client.listenerCount('error') === 0) {
        client.on('error', (err: Error) => logRedisError(this.logger, type, err));
      }
    }
    return cache;
  }

  getCache(name: string): Cache {
    const cache = this.caches.get(name);
    if (!cache) {
      throw new Error(`Get cache failed, ${name} is not found`);
    }
    return cache;
  }

  async flushAll() {
    const clients = new Set<RedisStore['client']>();
    const resets: Promise<void>[] = [];
    for (const cache of this.caches.values()) {
      const client = this.redisClients.get(cache.store);
      if (client) {
        if (clients.has(client)) {
          continue;
        }
        clients.add(client);
      }
      resets.push(cache.reset());
    }
    await Promise.all(resets);
  }

  private async closeDefaultRedisClient(client: RedisStore['client'], store = 'redis') {
    try {
      await closeRedisClient(client, this.logger, store);
    } catch (err) {
      this.logger.warn?.(`Failed to close Redis cache client [${store}]`, { store, err });
    }
  }

  private async closeRedisStore({ definition: { close }, ready }: RedisStoreEntry) {
    const connection = await ready;
    if (close && connection.store) {
      await close(connection.store);
    } else {
      await this.closeDefaultRedisClient(connection.client);
    }
  }

  async close() {
    this.closing ??= this.closeStores().finally(() => {
      this.closing = undefined;
    });
    await this.closing;
  }

  private async closeStores() {
    const pending = Array.from(this.pending.values()).flatMap((group) => Array.from(group, ({ ready }) => ready));
    await Promise.allSettled(pending);
    const redisStores = [...this.sharedRedisStores.values(), ...this.namedRedisStores.values()];
    const closing = [
      ...redisStores.map((entry) => this.closeRedisStore(entry)),
      ...Array.from(this.customStores.values(), async ({ store, close }) => close?.(store.store)),
    ];
    try {
      await Promise.all(closing);
    } finally {
      // Propagate the first hook failure only after every store has finished closing.
      await Promise.allSettled(closing);
      this.sharedRedisStores.clear();
      this.namedRedisStores.clear();
      this.customStores.clear();
      this.caches.clear();
    }
  }

  /**
   * @experimental
   */
  async createBloomFilter(options?: { store?: string; [key: string]: any }): Promise<BloomFilter> {
    const name = 'bloom-filter';
    const { store = this.defaultStore, ...opts } = options || {};
    let cache: Cache;
    try {
      cache = this.getCache(name);
    } catch (error) {
      cache = await this.createCache({ name, store, ...opts });
    }
    switch (store) {
      case 'memory':
        return new MemoryBloomFilter(cache);
      case 'redis':
        return new RedisBloomFilter(cache);
      default:
        throw new Error(`BloomFilter store [${store}] is not supported`);
    }
  }

  /**
   * @experimental
   */
  async createCounter(
    options: { name: string; prefix?: string; store?: string },
    lockManager?: LockManager,
  ): Promise<Counter> {
    const { store = this.defaultStore, name, prefix } = options || {};
    let cache: Cache;
    if (store !== 'memory') {
      try {
        cache = this.getCache(name);
      } catch (error) {
        cache = await this.createCache({ name, store, prefix });
      }
    }
    switch (store) {
      case 'memory':
        return new MemoryCounter();
      case 'redis':
        return new RedisCounter(cache);
      default:
        if (!lockManager) {
          throw new Error(`Counter store [${store}] is not supported`);
        }
        return new LockCounter(cache, lockManager);
    }
  }
}
