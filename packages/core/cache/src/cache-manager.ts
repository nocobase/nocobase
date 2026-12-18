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

type StoreEntry = {
  definition: StoreOptions;
  clientOptions?: ReturnType<typeof splitRedisOptions>['client'];
  ready: Promise<BasicCache | RedisConnection>;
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
  private sharedStores = new Map<StoreOptions, StoreEntry>();
  private namedStores = new Map<string, StoreEntry>();
  private pending = new Map<string, { options: CacheOptions; ready: Promise<Cache> }>();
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
        close: (redis: RedisStore) => closeRedisClient(redis.client, this.logger, 'redis'),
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
    const { name } = options;
    const pending = this.pending.get(name);
    if (pending && (options.store ?? this.defaultStore) !== 'memory' && lodash.isEqual(options, pending.options)) {
      return pending.ready;
    }
    // Serialize replacements of a named store, including retries after a failed initialization.
    const ready = (pending ? pending.ready.catch(() => undefined) : Promise.resolve()).then(() => {
      if (this.closing) {
        throw new Error('Cache manager is closing');
      }
      return this.initializeCache(options);
    });
    this.pending.set(name, { options, ready });
    try {
      return await ready;
    } finally {
      if (this.pending.get(name)?.ready === ready) {
        this.pending.delete(name);
      }
    }
  }

  private async initializeCache({ name, prefix, store = this.defaultStore, ...rawConfig }: CacheOptions) {
    const definition = this.storeTypes.get(store);
    if (!definition) {
      throw new Error(`Create cache failed, store type [${store}] is unavailable or not registered`);
    }
    const { store: factory, close: _close, ...defaults } = definition;
    const overrides = lodash.omitBy(rawConfig, lodash.isUndefined);
    const config = { ...defaults, ...overrides };
    const redis =
      factory === redisStore &&
      splitRedisOptions({
        ...config,
        socket: { ...defaults.socket, ...overrides.socket },
      });
    const redisDefaults = redis && splitRedisOptions(defaults);
    const shared = redis
      ? lodash.isEqual(redis.client, redisDefaults.client)
      : store !== 'memory' && lodash.isEmpty(overrides);
    const label = shared ? store : name;
    const open = async () => {
      if (redis) {
        const client = await openRedisClient(redis.client, label, this.logger, () => Boolean(this.closing));
        return { client };
      }
      return this.openCustomStore(factory, config, store);
    };
    const previous = this.namedStores.get(name);
    let entry: StoreEntry;
    if (shared) {
      entry = this.getSharedStore(definition, open);
    } else if (redis && previous?.definition === definition && lodash.isEqual(redis.client, previous.clientOptions)) {
      entry = previous;
    } else {
      entry = { definition, clientOptions: redis ? redis.client : undefined, ready: open() };
    }

    const resource = await entry.ready;
    let cacheStore: BasicCache;
    if ('client' in resource) {
      try {
        cacheStore = await wrapRedisStore(resource, redis.cache, lodash.isEqual(redis.cache, redisDefaults.cache));
      } catch (err) {
        if (!shared && entry !== previous) {
          await closeRedisClient(resource.client, this.logger, name).catch((closeError) => {
            this.logger.warn?.(`Failed to close Redis cache client [${name}]`, { store: name, err: closeError });
          });
        }
        throw err;
      }
    } else {
      cacheStore = resource;
    }
    if (shared) {
      this.namedStores.delete(name);
    } else {
      this.namedStores.set(name, entry);
    }
    const cache = new Cache({
      name,
      prefix: this.prefix ? (prefix ? `${this.prefix}:${prefix}` : this.prefix) : prefix,
      store: cacheStore,
    });
    this.caches.set(name, cache);
    if (previous && previous !== entry) {
      await this.closeStore(previous);
    }
    return cache;
  }

  private getSharedStore(definition: StoreOptions, open: () => StoreEntry['ready']) {
    let entry = this.sharedStores.get(definition);
    if (!entry) {
      const ready = open().catch((err) => {
        this.sharedStores.delete(definition);
        throw err;
      });
      entry = { definition, ready };
      this.sharedStores.set(definition, entry);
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
    const stores = new Map<Store | RedisStore['client'], Store>();
    for (const cache of this.caches.values()) {
      const store = cache.store.store;
      const redis = store as Partial<RedisStore>;
      stores.set(redis.name === 'redis' && redis.client ? redis.client : store, store);
    }
    await Promise.all(Array.from(stores.values(), (store) => store.reset()));
  }

  private async closeStore({ definition, ready }: StoreEntry) {
    const resource = await ready;
    if (definition.close && resource.store) {
      await definition.close(resource.store);
    } else if ('client' in resource) {
      await closeRedisClient(resource.client, this.logger, 'redis');
    }
  }

  async close() {
    this.closing ??= this.closeStores().finally(() => {
      this.closing = undefined;
    });
    await this.closing;
  }

  private async closeStores() {
    await Promise.allSettled(Array.from(this.pending.values(), ({ ready }) => ready));
    const stores = [...this.sharedStores.values(), ...this.namedStores.values()];
    const results = await Promise.allSettled(stores.map((entry) => this.closeStore(entry)));
    this.sharedStores.clear();
    this.namedStores.clear();
    this.caches.clear();
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn?.('Failed to close cache store', { store: 'cache', err: result.reason });
      }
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
