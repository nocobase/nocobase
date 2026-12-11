import { ConfigError } from './errors.js';
import type { ConfigChange } from './types.js';

export type ConfigStoreValue =
  string | number | boolean | null | readonly ConfigStoreJson[];

type ConfigStoreJson =
  ConfigStoreValue | { readonly [key: string]: ConfigStoreJson };

export interface ConfigStoreSnapshot {
  readonly revision: string;
  /** Values indexed by their full dotted paths. */
  readonly entries: Readonly<Record<string, ConfigStoreValue>>;
  /**
   * Stored entries the store could not decrypt, or plain text at a path that must be sealed, left out of `entries` so their paths fall back to the layers below.
   * Never carries a value or ciphertext.
   */
  readonly unsealable?: readonly ConfigStoreUnsealableEntry[];
}

/**
 * Why a stored entry could not be used: another key sealed it, its sealed data is damaged, or it holds plain text for
 * a path that must be sealed, such as a value a migration moved to a path that is now secret.
 */
export type ConfigStoreUnsealableReason =
  'keyMismatch' | 'corrupted' | 'plaintext';

export interface ConfigStoreUnsealableEntry {
  readonly path: string;
  readonly reason: ConfigStoreUnsealableReason;
}

export interface ConfigStoreWriteOptions {
  readonly expectedRevision: string;
  readonly actor?: string;
}

export interface ConfigStore {
  readonly name: string;
  readonly shared: boolean;
  /** Whether this store seals sensitive values at rest. Defaults to `true` when omitted. */
  readonly supportsSecrets?: boolean;
  read(): Promise<ConfigStoreSnapshot>;
  write(
    changes: readonly ConfigChange[],
    options: ConfigStoreWriteOptions,
  ): Promise<ConfigStoreSnapshot>;
  /** Optional cleanup hook invoked when the application shuts down. */
  shutdown?(): Promise<void>;
}

export class ConfigStoreError extends ConfigError {
  override readonly name: string = 'ConfigStoreError';

  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export class ConfigRevisionConflictError extends ConfigStoreError {
  override readonly name = 'ConfigRevisionConflictError';

  constructor() {
    super(
      'CONFIG_REVISION_CONFLICT',
      'The configuration store revision changed. Read it and retry.',
    );
  }
}

export class ConfigStoreUnavailableError extends ConfigStoreError {
  override readonly name = 'ConfigStoreUnavailableError';

  constructor(message = 'The configuration store is unavailable.') {
    super('CONFIG_STORE_UNAVAILABLE', message);
  }
}

export const maxConfigStoreEntries = 2000;

export function configStoreValue(value: unknown): ConfigStoreValue {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    throw new ConfigStoreError(
      'CONFIG_VALUE_NOT_LEAF',
      'Set a configuration leaf value.',
    );
  }
  // Reject functions, opaque objects, cycles and non-finite numbers before serializing.
  if (!isJson(value, new Set())) {
    throw new ConfigStoreError(
      'CONFIG_TYPE_MISMATCH',
      'Configuration values must be JSON compatible.',
    );
  }
  if (Buffer.byteLength(JSON.stringify(value)) > 64 * 1024) {
    throw new ConfigStoreError(
      'CONFIG_VALUE_TOO_LARGE',
      'A configuration value cannot exceed 64 KiB.',
    );
  }
  return value as ConfigStoreValue;
}

function isJson(value: unknown, ancestors: Set<object>): boolean {
  if (value === null || typeof value === 'boolean' || typeof value === 'string')
    return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || ancestors.has(value) || ancestors.size > 64)
    return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (
    !Array.isArray(value) &&
    prototype !== Object.prototype &&
    prototype !== null
  )
    return false;
  if (Object.hasOwn(value, 'toJSON')) return false;
  ancestors.add(value);
  const properties = Object.getOwnPropertyDescriptors(value);
  const values = Object.keys(value);
  const valid =
    (!Array.isArray(value) || values.length === value.length) &&
    values.every(
      (key) =>
        !['__proto__', 'prototype', 'constructor'].includes(key) &&
        Object.hasOwn(properties[key], 'value') &&
        isJson(properties[key].value as unknown, ancestors),
    );

  ancestors.delete(value);
  return valid;
}

export function checkConfigStorePath(path: string): void {
  if (
    path.length > 300 ||
    !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u.test(path) ||
    path
      .split('.')
      .some((part) => ['__proto__', 'prototype', 'constructor'].includes(part))
  ) {
    throw new ConfigStoreError(
      'CONFIG_PATH_INVALID',
      'Invalid configuration store path.',
    );
  }
}

export function applyConfigStoreChanges(
  entries: ConfigStoreSnapshot['entries'],
  changes: readonly ConfigChange[],
): ConfigStoreSnapshot['entries'] {
  const next = new Map(Object.entries(entries));
  for (const change of changes) {
    checkConfigStorePath(change.path);
    if (change.op === 'set')
      next.set(change.path, configStoreValue(change.value));
    else next.delete(change.path);
  }
  if (next.size > maxConfigStoreEntries) {
    throw new ConfigStoreError(
      'CONFIG_STORE_FULL',
      'The configuration store is limited to 2000 entries.',
    );
  }
  return Object.fromEntries(next);
}
