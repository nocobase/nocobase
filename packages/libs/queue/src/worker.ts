import { runWorkerTask } from '@nocobase/worker-thread';

import type { ConsumeHandler, QueueWorkerOptions } from './types.js';

export function createWorkerHandler<T>(
  entry: string | URL,
  options?: QueueWorkerOptions<T>,
): ConsumeHandler<T> {
  return async (channel, message, signal): Promise<void> => {
    const workerOptions = options?.workerOptions;
    const outcome = await runWorkerTask({
      entry,
      task: { channel, message },
      workerOptions:
        typeof workerOptions === 'function'
          ? () => workerOptions(channel, message)
          : workerOptions,
      signal,
      // Let the queue's existing shutdown grace period cover thread exit.
      abortTimeout: 0,
    });

    if (outcome.status === 'failed') throw outcome.error;
    if (outcome.status === 'interrupted') signal.throwIfAborted();
  };
}
