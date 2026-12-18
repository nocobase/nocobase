/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Cache as BasicCache, caching, Config } from 'cache-manager';
import { redisInsStore, RedisStore } from 'cache-manager-redis-yet';
import { createClient, RedisClientType } from 'redis';
import { pick } from 'lodash';

export interface CacheLogger {
  error(message: string, meta: { err: Error; store: string }): void;
  warn?(message: string, meta: { store: string; err?: unknown }): void;
  debug?(message: string, meta: { store: string }): void;
}

type ClientOptions = NonNullable<RedisClientType['options']>;

const clientOptionKeys = [
  'url',
  'socket',
  'username',
  'password',
  'name',
  'database',
  'pingInterval',
  'readonly',
  'legacyMode',
  'commandsQueueMaxLength',
  'disableOfflineQueue',
  'isolationPoolOptions',
  'scripts',
  'modules',
  'functions',
  'disableClientInfo',
  'clientInfoTag',
] as const satisfies readonly (keyof ClientOptions)[];

const reconnectDelay = (retries: number) => Math.min(retries * 100, 3000);

export function splitRedisOptions(options: ClientOptions & Config): { client: ClientOptions; cache: Config } {
  const { ttl, isCacheable, refreshThreshold } = options;
  const client = pick(options, clientOptionKeys);
  client.pingInterval ??= 30_000;
  client.socket = { keepAlive: 5000, reconnectStrategy: reconnectDelay, ...client.socket };
  return { client, cache: { ttl, isCacheable, refreshThreshold } };
}

export function logRedisError(logger: CacheLogger, store: string, err: Error) {
  logger.error(`Redis cache client error [${store}]: ${err.message}`, { err, store });
}

export type RedisConnection = {
  client: RedisClientType;
  store?: RedisStore;
  defaultCache?: Promise<BasicCache<RedisStore>>;
};

export async function wrapRedisStore(connection: RedisConnection, options: Config, useDefaults: boolean) {
  const wrap = async () => {
    const cache = await caching<RedisStore, Config>((config) => redisInsStore(connection.client, config), options);
    // Keep a real store for the registered close hook.
    connection.store ??= cache.store;
    return cache;
  };
  if (!useDefaults) {
    return wrap();
  }
  connection.defaultCache ??= wrap().catch((err) => {
    connection.defaultCache = undefined;
    throw err;
  });
  return connection.defaultCache;
}

export async function openRedisClient(
  options: ClientOptions,
  store: string,
  logger: CacheLogger,
  isClosing: () => boolean,
): Promise<RedisClientType> {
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
    return client;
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
  if (client.isOpen) {
    await client.disconnect();
  }
}
