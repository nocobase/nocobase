import type {
  RealtimeClient,
  RealtimeConnectionState,
  RealtimeEvent,
} from '@nocobase/realtime/client';

/** How long a read waits for topic acknowledgements before it falls back to HTTP. */
const FALLBACK_MS = 1000;

export interface ReadinessOptions {
  readonly onOpen?: () => void;
  readonly onRecovery?: () => void;
  readonly onPending?: () => void;
  /** Called when the topics fall back to HTTP because the connection is unavailable or a topic is refused. */
  readonly onFallback?: () => void;
  readonly onEvent?: (topic: string, event: RealtimeEvent) => void;
}
export interface RealtimeReadiness {
  wait(this: void): Promise<void>;
  close(this: void): void;
}

/** One acknowledgement barrier; transport opening never authorizes a snapshot by itself. */
export function watchReadiness(
  realtime: Pick<RealtimeClient, 'watch'> &
    Partial<Pick<RealtimeClient, 'state' | 'onStateChange'>>,
  topics: readonly string[],
  options: ReadinessOptions = {},
): RealtimeReadiness {
  const names = [...new Set(topics)];
  const acknowledged = new Set<string>();
  let prepared = false;
  let synchronized = false;
  let fallback = false;
  let closed = false;
  let resolve = () => {};
  let gate = new Promise<void>((done) => {
    resolve = done;
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const open = (offline: boolean, refused = false) => {
    if (closed || synchronized || (offline && fallback)) return;
    clearTimeout(timer);
    const recovery = prepared && (!offline || refused);
    fallback = offline;
    synchronized = !offline;
    // Recovery may invalidate a cached permission read before releasing new readers.
    if (recovery) options.onRecovery?.();
    if (offline) options.onFallback?.();
    resolve();
    if (!prepared) {
      prepared = true;
      options.onOpen?.();
    }
  };
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => open(true), FALLBACK_MS);
  };
  const pending = (topic: string) => {
    acknowledged.delete(topic);
    if (!synchronized && !fallback) return;
    synchronized = false;
    fallback = false;
    gate = new Promise<void>((done) => {
      resolve = done;
    });
    options.onPending?.();
    arm();
  };
  // A connection that is retrying, or closed, cannot acknowledge soon: read over HTTP at once.
  const unavailable = (state: RealtimeConnectionState | undefined) =>
    state === 'reconnecting' || state === 'closed';
  const stopState = realtime.onStateChange?.((state) => {
    if (synchronized || fallback || closed) return;
    if (unavailable(state)) open(true);
  });
  // The connection is an incremental channel, never a precondition for HTTP reads: a slow or blocked
  // handshake releases readers after the same short deadline, and a later acknowledgement still runs recovery.
  arm();
  const subscriptions = names.map((topic) =>
    realtime.watch(topic, {
      onReady: () => {
        acknowledged.add(topic);
        if (acknowledged.size === names.length) open(false);
      },
      onStateChange: (state) => {
        if (state !== 'subscribed') pending(topic);
      },
      onError: () => open(true, true),
      onEvent: (event) => options.onEvent?.(topic, event),
    }),
  );
  if (!names.length) open(false);
  else if (unavailable(realtime.state)) open(true);
  return {
    wait: () => gate,
    close: () => {
      closed = true;
      clearTimeout(timer);
      resolve();
      stopState?.();
      subscriptions.forEach((item) => item.close());
    },
  };
}
