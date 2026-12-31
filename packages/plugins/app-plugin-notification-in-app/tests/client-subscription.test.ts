import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RealtimeClient, RealtimeListener } from '@nocobase/app-client';

import { IN_APP_NOTIFICATION_REALTIME_TOPIC } from '../shared/realtime.js';
import { subscribeToInboxInvalidations } from '../client/subscription.js';

describe('in-app notification Client subscription', () => {
  afterEach(() => vi.useRealTimers());
  it('refreshes after connection recovery and valid events, but not on focus', async () => {
    vi.useFakeTimers();
    let eventListener: RealtimeListener<unknown> | undefined;
    let openListener: (() => void) | undefined;
    const unsubscribeEvent = vi.fn();
    const realtime: Pick<RealtimeClient, 'watch'> = {
      watch: vi.fn((topic, options) => {
        expect(topic).toBe(IN_APP_NOTIFICATION_REALTIME_TOPIC);
        eventListener = options?.onEvent as RealtimeListener<unknown>;
        openListener = options?.onReady;
        return {
          state: 'subscribed',
          error: undefined,
          retry: vi.fn(),
          close: unsubscribeEvent,
        };
      }),
    };
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const refresh = vi.fn();

    const cleanup = subscribeToInboxInvalidations(realtime, target, refresh);

    openListener?.();
    await vi.advanceTimersByTimeAsync(100);
    eventListener?.({
      type: 'event',
      topic: IN_APP_NOTIFICATION_REALTIME_TOPIC,
      payload: { kind: 'unrelated' },
      publishedAt: '2026-09-02T00:00:00.000Z',
    });
    eventListener?.({
      type: 'event',
      topic: IN_APP_NOTIFICATION_REALTIME_TOPIC,
      payload: { kind: 'inbox.changed' },
      publishedAt: '2026-09-02T00:00:01.000Z',
    });
    await vi.advanceTimersByTimeAsync(100);
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(100);

    expect(refresh).toHaveBeenCalledTimes(2);
    expect(target.addEventListener).not.toHaveBeenCalled();

    cleanup();

    expect(unsubscribeEvent).toHaveBeenCalledOnce();
  });
});
