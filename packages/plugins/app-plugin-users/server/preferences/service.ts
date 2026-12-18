/**
 * Per-user preferences: small values a person chooses for themselves (their language, their theme, whether the inbox
 * chimes), kept on the server so they follow the person to every browser. Each value is JSON under a key the
 * application names; this service only stores them and never interprets one. Who may read or write whose preferences
 * is the caller's decision: the HTTP API serves only the signed-in person's own.
 */
import {
  lockUserForAdministration,
  UserAdministrationError,
} from '@nocobase/app-plugin-authentication';
import { randomUUID } from 'node:crypto';

import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';

const TABLE = 'userPreferences';

/** A key: lower-case letters, digits, dots, dashes and underscores, starting with a letter, at most 100 characters. */
export const USER_PREFERENCE_KEY_PATTERN: RegExp = /^[a-z][a-z0-9._-]{0,99}$/u;

/** The longest a value may be once written as JSON. */
export const MAX_USER_PREFERENCE_BYTES = 4096;

/** People per query when reading one key for many, below every dialect's bound-parameter limit. */
const BATCH_SIZE = 500;

/** At most this many preferences per person. */
export const MAX_USER_PREFERENCES = 200;

export type UserPreferenceValue =
  | string
  | number
  | boolean
  | null
  | readonly UserPreferenceValue[]
  | { readonly [key: string]: UserPreferenceValue };

export type UserPreferences = Readonly<Record<string, UserPreferenceValue>>;

export class UserPreferenceError extends Error {
  constructor(
    readonly code:
      | 'INVALID_PREFERENCE_KEY'
      | 'INVALID_PREFERENCE_VALUE'
      | 'TOO_MANY_PREFERENCES',
    message: string,
  ) {
    super(message);
    this.name = 'UserPreferenceError';
  }
}

export interface UserPreferencesService {
  /** Every preference of `userId`, by key. */
  list(userId: string): Promise<UserPreferences>;
  /** Reads through a caller-owned transaction when a connection is supplied. */
  get(
    userId: string,
    key: string,
    connection?: DatabaseConnection,
  ): Promise<UserPreferenceValue | undefined>;
  /** The value of `key` for each listed person who has one, read in batches. */
  getForUsers(
    userIds: readonly string[],
    key: string,
  ): Promise<ReadonlyMap<string, UserPreferenceValue>>;
  /** Stores one value, replacing what the key held; inside a caller-owned transaction when a connection is supplied. */
  set(
    userId: string,
    key: string,
    value: unknown,
    connection?: DatabaseConnection,
  ): Promise<void>;
  /** Stores several values in one transaction. */
  setMany(
    userId: string,
    values: Readonly<Record<string, unknown>>,
  ): Promise<void>;
  remove(userId: string, key: string): Promise<void>;
  /** Every preference of `userId`, as when the account is deleted. */
  removeAll(userId: string, connection?: DatabaseConnection): Promise<void>;
}

export interface UserPreferencesServiceOptions {
  readonly database: Pick<DatabaseManager, 'connection' | 'transaction'>;
}

interface PreferenceRow {
  readonly key: string;
  readonly value: string;
}

export function checkPreferenceKey(key: unknown): string {
  if (typeof key !== 'string' || !USER_PREFERENCE_KEY_PATTERN.test(key))
    throw new UserPreferenceError(
      'INVALID_PREFERENCE_KEY',
      'A preference key is 1 to 100 lower-case letters, digits, dots, dashes or underscores, starting with a letter.',
    );
  return key;
}

/** The value as stored: JSON text of at most `MAX_USER_PREFERENCE_BYTES`. */
export function encodePreferenceValue(value: unknown): string {
  let text: string | undefined;
  try {
    text = JSON.stringify(value);
  } catch {
    text = undefined;
  }
  if (text === undefined || value === undefined)
    throw new UserPreferenceError(
      'INVALID_PREFERENCE_VALUE',
      'A preference value must be JSON.',
    );
  if (new TextEncoder().encode(text).length > MAX_USER_PREFERENCE_BYTES)
    throw new UserPreferenceError(
      'INVALID_PREFERENCE_VALUE',
      `A preference value must be at most ${MAX_USER_PREFERENCE_BYTES} bytes of JSON.`,
    );
  return text;
}

function decode(text: string): UserPreferenceValue | undefined {
  try {
    return JSON.parse(text) as UserPreferenceValue;
  } catch {
    return undefined;
  }
}

export function createUserPreferencesService(
  options: UserPreferencesServiceOptions,
): UserPreferencesService {
  const { database } = options;

  function checkCount(count: number) {
    if (count > MAX_USER_PREFERENCES)
      throw new UserPreferenceError(
        'TOO_MANY_PREFERENCES',
        `A person keeps at most ${MAX_USER_PREFERENCES} preferences.`,
      );
  }

  async function write(
    connection: DatabaseConnection,
    userId: string,
    entries: readonly (readonly [string, string])[],
  ) {
    if (!entries.length) return;
    if (connection.dialect === 'sqlite') {
      // Acquire SQLite's writer lock before reading the quota. An empty key
      // cannot exist, and preference-only callers may not write the user table.
      await connection.query
        .updateTable(TABLE)
        .set({ userId })
        .where('userId', '=', userId)
        .where('key', '=', '')
        .execute();
    } else {
      // The owner row exists even before the first preference.
      await lockUserForAdministration(connection, userId);
    }
    const owner = await connection.query
      .selectFrom('user')
      .select('id')
      .where('id', '=', userId)
      .where('deletedAt', 'is', null)
      .executeTakeFirst();
    if (!owner)
      throw new UserAdministrationError('USER_NOT_FOUND', 'User not found.');
    const rows = await connection.query
      .selectFrom(TABLE)
      .select(['key', 'id', 'createdAt'])
      .where('userId', '=', userId)
      .execute();
    const held = new Map(rows.map((row) => [String(row.key), row]));
    const replacing = entries
      .filter(([key]) => held.has(key))
      .map(([key]) => key);
    checkCount(held.size + entries.length - replacing.length);
    const now = new Date();
    if (entries.length === 1 && replacing.length) {
      await connection.query
        .updateTable(TABLE)
        .set({ value: entries[0][1], updatedAt: now })
        .where('userId', '=', userId)
        .where('key', '=', entries[0][0])
        .execute();
      return;
    }
    // Replace the submitted keys as a batch, preserving IDs and creation times.
    if (replacing.length)
      await connection.query
        .deleteFrom(TABLE)
        .where('userId', '=', userId)
        .where('key', 'in', replacing)
        .execute();
    for (let i = 0; i < entries.length; i += 100) {
      await connection.query
        .insertInto(TABLE)
        .values(
          entries.slice(i, i + 100).map(([key, value]) => {
            const existing = held.get(key);
            return {
              id: existing?.id ?? randomUUID(),
              userId,
              key,
              value,
              createdAt: existing?.createdAt ?? now,
              updatedAt: now,
            };
          }),
        )
        .execute();
    }
  }

  return {
    async list(userId) {
      const rows = await database
        .connection()
        .query.selectFrom(TABLE)
        .select(['key', 'value'])
        .where('userId', '=', userId)
        .orderBy('key', 'asc')
        .execute();
      const result: Record<string, UserPreferenceValue> = {};
      for (const row of rows as unknown as PreferenceRow[]) {
        const value = decode(row.value);
        if (value !== undefined) result[row.key] = value;
      }
      return result;
    },

    async get(userId, key, connection) {
      const row = await (connection ?? database.connection()).query
        .selectFrom(TABLE)
        .select(['key', 'value'])
        .where('userId', '=', userId)
        .where('key', '=', checkPreferenceKey(key))
        .executeTakeFirst<PreferenceRow>();
      return row ? decode(row.value) : undefined;
    },

    async getForUsers(userIds, key) {
      const checked = checkPreferenceKey(key);
      const found = new Map<string, UserPreferenceValue>();
      const unique = [...new Set(userIds)];
      for (let index = 0; index < unique.length; index += BATCH_SIZE) {
        const rows = await database
          .connection()
          .query.selectFrom(TABLE)
          .select(['userId', 'value'])
          .where('key', '=', checked)
          .where('userId', 'in', unique.slice(index, index + BATCH_SIZE))
          .execute();
        for (const row of rows as unknown as {
          readonly userId: string;
          readonly value: string;
        }[]) {
          const value = decode(row.value);
          if (value !== undefined) found.set(row.userId, value);
        }
      }
      return found;
    },

    async set(userId, key, value, connection) {
      const checked = checkPreferenceKey(key);
      const text = encodePreferenceValue(value);
      if (connection) return write(connection, userId, [[checked, text]]);
      await database.transaction((transaction) =>
        write(transaction, userId, [[checked, text]]),
      );
    },

    async setMany(userId, values) {
      checkCount(Object.keys(values).length);
      const entries = Object.entries(values).map(
        ([key, value]) =>
          [checkPreferenceKey(key), encodePreferenceValue(value)] as const,
      );
      await database.transaction((connection) =>
        write(connection, userId, entries),
      );
    },

    async remove(userId, key) {
      await database
        .connection()
        .query.deleteFrom(TABLE)
        .where('userId', '=', userId)
        .where('key', '=', checkPreferenceKey(key))
        .execute();
    },

    async removeAll(userId, connection) {
      await (connection ?? database.connection()).query
        .deleteFrom(TABLE)
        .where('userId', '=', userId)
        .execute();
    },
  };
}
