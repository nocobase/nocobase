import { afterEach, expect, it, vi } from 'vitest';
import type {
  RealtimeConnectionState,
  RealtimeWatchOptions,
} from '@nocobase/realtime/client';
import { watchReadiness } from '../src/realtime-readiness.js';
afterEach(() => vi.useRealTimers());
it('releases HTTP reads while a slow transport is still connecting and recovers once per generation', async () => {
  vi.useFakeTimers();
  const watchers: RealtimeWatchOptions<unknown>[] = [];
  let connection: ((state: RealtimeConnectionState) => void) | undefined;
  const opened = vi.fn(),
    recover = vi.fn(),
    pending = vi.fn();
  const barrier = watchReadiness(
    {
      state: 'connecting',
      onStateChange: (listener) => {
        connection = listener;
        return () => {};
      },
      watch: (_topic, options = {}) => {
        watchers.push(options);
        return {
          state: 'pending',
          error: undefined,
          retry: () => {},
          close: () => {},
        };
      },
    },
    ['one', 'two'],
    { onOpen: opened, onRecovery: recover, onPending: pending },
  );
  await vi.advanceTimersByTimeAsync(999);
  expect(opened).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await barrier.wait();
  expect(opened).toHaveBeenCalledOnce();
  expect(recover).not.toHaveBeenCalled();
  // The late handshake still refreshes what was read over HTTP, once.
  connection?.('open');
  watchers.forEach((watch) => watch.onReady?.());
  expect(recover).toHaveBeenCalledOnce();
  watchers.forEach((watch) => watch.onReady?.());
  expect(recover).toHaveBeenCalledOnce();
  watchers.forEach((watch) => watch.onStateChange?.('pending'));
  await vi.advanceTimersByTimeAsync(1000);
  expect(pending).toHaveBeenCalledOnce();
  expect(recover).toHaveBeenCalledOnce();
  watchers.forEach((watch) => watch.onReady?.());
  expect(recover).toHaveBeenCalledTimes(2);
  barrier.close();
});
it('falls back to HTTP at once when the connection is retrying or drops while reads wait', async () => {
  vi.useFakeTimers();
  let connection: ((state: RealtimeConnectionState) => void) | undefined;
  const watchers: RealtimeWatchOptions<unknown>[] = [];
  const opened = vi.fn(),
    fallback = vi.fn(),
    recover = vi.fn();
  const realtime = {
    state: 'reconnecting' as RealtimeConnectionState,
    onStateChange: (listener: (state: RealtimeConnectionState) => void) => {
      connection = listener;
      return () => {};
    },
    watch: (_topic: string, options: RealtimeWatchOptions<unknown> = {}) => {
      watchers.push(options);
      return {
        state: 'pending' as const,
        error: undefined,
        retry: () => {},
        close: () => {},
      };
    },
  };
  const barrier = watchReadiness(realtime, ['one'], {
    onOpen: opened,
    onFallback: fallback,
    onRecovery: recover,
  });
  await barrier.wait();
  expect(opened).toHaveBeenCalledOnce();
  expect(fallback).toHaveBeenCalledOnce();
  watchers[0]!.onReady?.();
  expect(recover).toHaveBeenCalledOnce();
  // A dropped connection re-gates reads, then releases them without waiting for the deadline.
  watchers[0]!.onStateChange?.('pending');
  connection?.('reconnecting');
  await barrier.wait();
  expect(fallback).toHaveBeenCalledTimes(2);
  barrier.close();
});
it('releases HTTP reads on refusal without losing the later acknowledgement recovery', async () => {
  let watch: RealtimeWatchOptions<unknown> = {};
  const recover = vi.fn();
  const barrier = watchReadiness(
    {
      watch: (_topic, options = {}) => {
        watch = options;
        return {
          state: 'pending',
          error: undefined,
          retry: () => {},
          close: () => {},
        };
      },
    },
    ['one'],
    { onRecovery: recover },
  );
  watch.onError?.({
    type: 'error',
    code: 'FORBIDDEN',
    message: 'Denied',
  } as never);
  await barrier.wait();
  expect(recover).not.toHaveBeenCalled();
  watch.onReady?.();
  expect(recover).toHaveBeenCalledOnce();
  barrier.close();
});
