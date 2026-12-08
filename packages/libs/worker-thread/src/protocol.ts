import { isNativeError } from 'node:util/types';
import type { MessagePort, Worker } from 'node:worker_threads';

import { createBirpc, type BirpcReturn } from 'birpc';

const protocol = 'nocobase.worker-thread/birpc/1';

export interface WorkerMethods<TInput, TResult> {
  'task:ready': () => void;
  'task:run': (
    input: TInput,
  ) => WorkerResult<TResult> | Promise<WorkerResult<TResult>>;
  'cancel:abort': () => void;
}

export type WorkerResult<TResult> =
  | { readonly status: 'done'; readonly value: TResult }
  | { readonly status: 'interrupted' };

export interface HostMethods<TProgress> {
  'host:call': (path: string[], args: unknown[]) => unknown;
  'progress:report': (progress: TProgress) => void | Promise<void>;
}

interface ErrorData {
  name: string;
  message: string;
  stack?: string;
  code?: unknown;
  cause?: unknown;
  causeError?: ErrorData;
}

function isErrorData(value: unknown): value is ErrorData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'message' in value &&
    typeof value.message === 'string' &&
    (!('stack' in value) ||
      value.stack === undefined ||
      typeof value.stack === 'string')
  );
}

function toErrorData(
  value: unknown,
  seen: WeakMap<object, ErrorData> = new WeakMap(),
): ErrorData {
  try {
    if (!isErrorData(value)) return { name: 'Error', message: String(value) };
    const existing = seen.get(value);
    if (existing) return existing;

    const { name, message, stack } = value;
    const data: ErrorData = { name, message, stack };
    seen.set(value, data);
    try {
      if ('code' in value) data.code = structuredClone(value.code);
    } catch {
      // Optional metadata must not prevent delivery of the error.
    }
    try {
      if ('cause' in value) {
        const cause = value.cause;
        if (isNativeError(cause)) {
          data.causeError = toErrorData(cause, seen);
        } else {
          data.cause = structuredClone(cause);
        }
      }
    } catch {
      // Preserve the error and its code if the cause cannot be cloned.
    }
    return data;
  } catch {
    return {
      name: 'Error',
      message: 'The thrown value could not be serialized.',
    };
  }
}

function fromErrorData(
  data: ErrorData,
  seen: WeakMap<ErrorData, Error> = new WeakMap(),
): Error {
  const existing = seen.get(data);
  if (existing) return existing;

  const error = new Error(data.message);
  seen.set(data, error);
  error.name = data.name;
  if (data.stack !== undefined) error.stack = data.stack;
  if ('code' in data) Object.assign(error, { code: data.code });
  const causeError = isErrorData(data.causeError) ? data.causeError : undefined;
  if (causeError || 'cause' in data) {
    Object.defineProperty(error, 'cause', {
      value: causeError ? fromErrorData(causeError, seen) : data.cause,
      writable: true,
      configurable: true,
    });
  }
  return error;
}

export function asError(value: unknown): Error {
  try {
    if (value instanceof Error) return value;
  } catch {
    // A thrown proxy can reject prototype inspection.
  }
  return fromErrorData(toErrorData(value));
}

export function validateTimeout(
  name: string,
  value: number,
  min: number,
): void {
  if (!Number.isInteger(value) || value < min || value > 2_147_483_647) {
    throw new RangeError(
      `${name} must be an integer between ${min} and 2147483647 milliseconds.`,
    );
  }
}

function isEnvelope(
  value: unknown,
): value is { protocol: typeof protocol; message?: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'protocol' in value &&
    value.protocol === protocol
  );
}

function decode(message: unknown): object {
  if (typeof message === 'object' && message !== null && 't' in message) {
    if (
      message.t === 'q' &&
      'm' in message &&
      typeof message.m === 'string' &&
      'a' in message &&
      Array.isArray(message.a) &&
      (!('i' in message) || typeof message.i === 'string')
    ) {
      return message;
    }
    if (message.t === 's' && 'i' in message && typeof message.i === 'string') {
      if ('e' in message && !('r' in message) && isErrorData(message.e)) {
        return { ...message, e: fromErrorData(message.e) };
      }
      if ('r' in message && !('e' in message)) return message;
    }
  }
  throw new TypeError('Invalid worker RPC message.');
}

/** Keep ordinary Worker messages separate and preserve Error details under structured clone. */
export function connect<TRemote extends object, TLocal extends object>(
  port: Pick<MessagePort | Worker, 'on' | 'off' | 'postMessage'>,
  methods: TLocal,
  timeout: number,
  fail: (error: unknown) => void,
): BirpcReturn<TRemote, TLocal, false> {
  let listener: ((data: unknown) => void) | undefined;
  return createBirpc<TRemote, TLocal, false>(methods, {
    proxify: false,
    timeout,
    post: (message: unknown) => {
      if (!listener) return;
      if (
        typeof message === 'object' &&
        message !== null &&
        't' in message &&
        message.t === 's' &&
        'e' in message
      ) {
        const error = toErrorData(message.e);
        try {
          port.postMessage({ protocol, message: { ...message, e: error } });
        } catch {
          // A deep chain can exceed the clone limit when wrapped in the full reply.
          const { name, message: detail, stack } = error;
          port.postMessage({
            protocol,
            message: { ...message, e: { name, message: detail, stack } },
          });
        }
        return;
      }
      port.postMessage({ protocol, message });
    },
    on: (receive) => {
      listener = (data) => {
        if (!isEnvelope(data)) return;
        try {
          // Birpc owns request IDs and matching. Receive can return a promise.
          void Promise.resolve(receive(decode(data.message))).catch(fail);
        } catch (error) {
          fail(error);
        }
      };
      port.on('message', listener);
    },
    off: () => {
      if (listener) port.off('message', listener);
      listener = undefined;
    },
    resolver: (name, method) => {
      if (!Object.hasOwn(methods, name)) return undefined;
      return async (...args: unknown[]) => {
        try {
          return await method(...args);
        } catch (error) {
          // Birpc treats truthy thrown values as errors.
          throw asError(error);
        }
      };
    },
    // Birpc supplies the method for response post errors and retries as an error response.
    onGeneralError: (_error, method) => method !== undefined,
  });
}
