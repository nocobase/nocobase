/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { caching, Config } from 'cache-manager';
import { redisInsStore, RedisStore } from 'cache-manager-redis-yet';
import { createClient, RedisClientType } from 'redis';

export interface CacheLogger {
  error(message: string, meta: { err: Error; store: string }): void;
  warn?(message: string, meta: { store: string; err?: unknown }): void;
  debug?(message: string, meta: { store: string }): void;
}

// LRU settings can accompany a request regardless of the selected store.
const memoryOptions = [
  'shouldCloneBeforeSet',
  'max',
  'maxSize',
  'sizeCalculation',
  'ttlAutopurge',
  'ttlResolution',
  'updateAgeOnGet',
  'updateAgeOnHas',
  'allowStale',
  'noDeleteOnFetchRejection',
  'noDeleteOnStaleGet',
  'fetchContext',
  'maxEntrySize',
  'noDisposeOnSet',
  'noUpdateTTL',
  'dispose',
  'disposeAfter',
  'fetchMethod',
  'allowStaleOnFetchRejection',
  'allowStaleOnFetchAbort',
  'ignoreFetchAbort',
];

type ClientOptions = NonNullable<RedisClientType['options']>;

const reconnectDelay = (retries: number) => Math.min(retries * 100, 3000);

export function splitRedisOptions({ ttl, isCacheable, refreshThreshold, ...client }: ClientOptions & Config) {
  for (const key of memoryOptions) {
    delete client[key];
  }
  client.pingInterval ??= 30_000;
  client.socket = { keepAlive: 5000, reconnectStrategy: reconnectDelay, ...client.socket };
  return { client, cache: { ttl, isCacheable, refreshThreshold } };
}

export function logRedisError(logger: CacheLogger, store: string, err: Error) {
  logger.error(`Redis cache client error [${store}]: ${err.message}`, { err, store });
}

export function wrapRedisStore(client: RedisClientType, options: Config) {
  return caching<RedisStore, Config>((config) => redisInsStore(client, config), options);
}

export async function openRedisStore(
  options: ClientOptions,
  cacheOptions: Config,
  store: string,
  logger: CacheLogger,
  isClosing: () => boolean,
) {
  const strategy = options.socket.reconnectStrategy;
  const client = createClient({
    ...options,
    socket: {
      ...options.socket,
      reconnectStrategy: (retries, cause) => {
        // Let the active connection attempt finish, but stop retrying during manager shutdown.
        if (isClosing()) {
          return false;
        }
        return typeof strategy === 'function' ? strategy(retries, cause) : strategy;
      },
    },
  });
  client.on('error', (err: Error) => logRedisError(logger, store, err));
  client.on('reconnecting', () => logger.warn?.(`Redis cache client reconnecting [${store}]`, { store }));
  client.on('ready', () => logger.debug?.(`Redis cache client ready [${store}]`, { store }));
  client.on('end', () => logger.debug?.(`Redis cache client closed [${store}]`, { store }));
  try {
    await client.connect();
    if (isClosing()) {
      throw new Error('Redis cache client closed during connection');
    }
    return await wrapRedisStore(client, cacheOptions);
  } catch (err) {
    if (client.isOpen) {
      try {
        await client.disconnect();
      } catch (disconnectError) {
        logger.warn?.(`Failed to disconnect Redis cache client [${store}]`, { err: disconnectError, store });
      }
    }
    throw err;
  }
}

export async function closeRedisClient(client: RedisClientType, logger: CacheLogger, store: string) {
  if (!client?.isOpen) {
    return;
  }
  if (client.isReady) {
    try {
      await client.quit();
      return;
    } catch (err) {
      logger.warn?.(`Failed to quit Redis cache client [${store}]`, { err, store });
    }
  }
  await client.disconnect();
}
