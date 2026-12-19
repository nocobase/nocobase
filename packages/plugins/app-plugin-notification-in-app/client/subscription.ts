import {
  createRealtimeRefresh,
  type RealtimeClient,
} from '@nocobase/app-client';

import { IN_APP_NOTIFICATION_REALTIME_TOPIC } from '../shared/realtime.js';

/** @deprecated `subscribeToInboxInvalidations` no longer refreshes on focus; pass `undefined`. */
export interface InboxFocusTarget {
  addEventListener(type: 'focus', listener: EventListener): void;
  removeEventListener(type: 'focus', listener: EventListener): void;
}

/**
 * Refreshes when the inbox topic is acknowledged, including after a reconnect, and when the inbox changes.
 * `target` is no longer used: focusing the window does not refresh, because the realtime connection already
 * reports every change and recovers what it missed.
 */
export function subscribeToInboxInvalidations(
  realtime: Pick<RealtimeClient, 'watch'>,
  _target: InboxFocusTarget | undefined,
  refresh: (signal: AbortSignal) => void | Promise<unknown>,
): () => void {
  const scheduled = createRealtimeRefresh(refresh);
  const subscription = realtime.watch<unknown>(
    IN_APP_NOTIFICATION_REALTIME_TOPIC,
    {
      onReady: scheduled.retry,
      onEvent: (event): void => {
        if (isInboxChanged(event.payload)) scheduled.request();
      },
    },
  );

  return (): void => {
    subscription.close();
    scheduled.close();
  };
}

function isInboxChanged(payload: unknown): boolean {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'kind' in payload &&
    payload.kind === 'inbox.changed'
  );
}
