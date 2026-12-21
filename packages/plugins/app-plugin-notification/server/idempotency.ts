import { createHash } from 'node:crypto';

import type { NotificationChannelMap, NotificationSendInput } from './types.js';
import type { NotificationSource } from './source.js';

const IDEMPOTENCY_KEY_MAX_LENGTH = 191;

export function validateNotificationIdempotencyKey(value: string): void {
  if (typeof value !== 'string' || !value || value !== value.trim()) {
    throw new Error(
      'Notification idempotencyKey must be a non-empty trimmed string.',
    );
  }
  if (value.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
    throw new Error(
      `Notification idempotencyKey must not exceed ${IDEMPOTENCY_KEY_MAX_LENGTH} characters.`,
    );
  }
}

/**
 * What makes two `send()` calls the same request: the kind, source and validated messages. Plain JSON, `$`-prefixed keys
 * included, fingerprints as it did before kinds and dates were taken into account, so a send without a kind or a date
 * still replays under its key after an upgrade. A date is written as its instant, and the paths that held dates are
 * listed beside the body, so a date never reads like the same text or a plain object that looks like one.
 */
export function notificationRequestFingerprint<
  TChannels extends NotificationChannelMap,
>(input: NotificationSendInput<TChannels>): string {
  const dates: (readonly string[])[] = [];
  const body = normalizeValue(
    {
      kind: input.kind,
      source: {
        type: input.source?.type ?? 'application',
        referenceId: input.source?.referenceId,
      },
      messages: input.messages,
    },
    [],
    dates,
  );
  const canonical =
    dates.length && isRecord(body) ? { ...body, $dates: dates } : body;
  return `v2:${createHash('sha256')
    .update(JSON.stringify(canonical))
    .digest('hex')}`;
}

/**
 * What makes two `notify()` calls the same request: the kind, people, selected channel types, data, target and source. The
 * messages are left out on purpose, because they follow each person's preferences and language at the time of the
 * first call: a repeat after a preference changed is still the same request and returns the first send.
 */
export function notifyRequestFingerprint(input: {
  readonly kind: string;
  readonly to: readonly string[];
  readonly channelTypes?: readonly string[];
  readonly data?: unknown;
  readonly target?: unknown;
  readonly source?: NotificationSource;
}): string {
  const canonical = fingerprintValue(
    {
      kind: input.kind,
      to: [...input.to].sort(compareCanonicalStrings),
      channelTypes:
        input.channelTypes &&
        [...new Set(input.channelTypes)].sort(compareCanonicalStrings),
      data: input.data ?? {},
      target: input.target,
      source: input.source,
    },
    'notify',
  );
  return `notify:v1:${createHash('sha256')
    .update(JSON.stringify(canonical))
    .digest('hex')}`;
}

/**
 * The canonical form of a `notify()` input, so that two inputs fingerprint alike only when they hold the same values.
 * Supported: plain objects and arrays of them, strings, finite numbers, booleans, null, `undefined` object members
 * (left out, as JSON leaves them out) and valid `Date`s, which keep their instant. Anything else, such as a `Map`, a
 * class instance, a function, `NaN` or an invalid date, would lose its value in JSON and is refused rather than letting
 * different requests look the same.
 */
function fingerprintValue(value: unknown, path: string): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean')
    return value;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value;
  } else if (value instanceof Date) {
    if (!Number.isNaN(value.getTime())) return { $date: value.toISOString() };
  } else if (Array.isArray(value)) {
    return value.map((item, index) => {
      if (item === undefined) unsupportedNotifyValue(`${path}[${index}]`);
      return fingerprintValue(item, `${path}[${index}]`);
    });
  } else if (typeof value === 'object') {
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
      const record = value as Record<string, unknown>;
      // A date encodes as `{ $date }`, so an object with a `$` key is wrapped in `{ $object }` to stay distinct from one.
      const entries = Object.keys(record)
        .filter((key) => record[key] !== undefined)
        .sort(compareCanonicalStrings)
        .map((key): [string, unknown] => [
          key,
          fingerprintValue(record[key], `${path}.${key}`),
        ]);
      const normalized: Record<string, unknown> = Object.fromEntries(entries);
      return Object.keys(normalized).some((key) => key.startsWith('$'))
        ? { $object: normalized }
        : normalized;
    }
  }
  return unsupportedNotifyValue(path);
}

function unsupportedNotifyValue(path: string): never {
  throw new TypeError(
    `Notification ${path} holds a value notify() cannot compare for idempotency: use JSON values or valid Dates.`,
  );
}

/** The canonical form of plain JSON, unchanged from earlier releases; dates are recorded in `dates` by path. */
function normalizeValue(
  value: unknown,
  path: readonly string[],
  dates: (readonly string[])[],
): unknown {
  // A date has no enumerable members: without this every date would read as `{}`, and sends differing only in a date
  // would look the same.
  if (value instanceof Date) {
    dates.push(path);
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (Array.isArray(value))
    return value.map((item, index) =>
      normalizeValue(item, [...path, String(index)], dates),
    );
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => compareCanonicalStrings(left, right))
      .map(([key, item]) => [key, normalizeValue(item, [...path, key], dates)]),
  );
}

function compareCanonicalStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
