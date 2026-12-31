// The work the worker fixtures do, chosen by their payload.
import { setTimeout as sleep } from 'node:timers/promises';

export interface Payload {
  readonly action?: string;
  readonly ms?: number;
  readonly failUntil?: number;
  readonly tag?: string;
}

export function spin(ms: number): void {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* Blocks this thread only. */
  }
}

function aborted(signal: AbortSignal): Promise<void> {
  return signal.aborted
    ? Promise.resolve()
    : new Promise((resolve) =>
        signal.addEventListener('abort', () => resolve(), { once: true }),
      );
}

const started = new Set([
  'forever',
  'cooperate',
  'timer',
  'timeout',
  'interrupt',
  'exit-on-abort',
  'finish-after-abort',
  'fail',
]);

export async function act(
  { action = 'spin', ms = 0 }: Payload,
  signal: AbortSignal,
  reportProgress?: (progress: number) => Promise<void>,
): Promise<void> {
  // Tells a test the work has started, so it can abort it from outside.
  if (started.has(action)) await reportProgress?.(0);
  if (action === 'progress') {
    spin(ms);
    await reportProgress?.(50);
    spin(ms);
    await reportProgress?.(100);
  } else if (action === 'spin') {
    spin(ms);
  } else if (action === 'forever') {
    for (;;) spin(1000);
  } else if (action === 'cooperate') {
    await aborted(signal);
    signal.throwIfAborted();
  } else if (action === 'timer') {
    // Node rejects with an AbortError whose cause is the signal's reason.
    await sleep(60_000, undefined, { signal });
  } else if (action === 'timeout') {
    // A business timeout of its own stays an ordinary failure.
    await sleep(60_000, undefined, { signal: AbortSignal.timeout(100) });
  } else if (action === 'interrupt') {
    // What a job throws to say it stopped for the abort.
    await aborted(signal);
    throw Object.assign(new Error('stopped'), { name: 'JobInterruptedError' });
  } else if (action === 'exit-on-abort') {
    // Stops for the abort by exiting, without a result.
    await aborted(signal);
    process.exit(0);
  } else if (action === 'finish-after-abort') {
    await aborted(signal);
  } else if (action === 'fail') {
    throw Object.assign(new RangeError('computation failed'), {
      code: 'REPORT_FAILED',
    });
  } else if (action === 'exit') {
    process.exit(3);
  } else if (action === 'bad-progress') {
    await reportProgress?.(150);
  }
}
