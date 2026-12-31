import { pathToFileURL } from 'node:url';

import {
  runWorker,
  type ModuleWorkerTask,
  type WorkerEntry,
} from '@nocobase/worker-thread';

import type {
  ConsumeHandler,
  QueueWorkerOptions,
  QueueWorkerTask,
} from './types.js';

const moduleWorkerEntry = new URL(
  import.meta.url.endsWith('.ts') ? './worker-entry.ts' : './worker-entry.js',
  import.meta.url,
);

export function createWorkerHandler<T>(
  entry: WorkerEntry,
  options?: QueueWorkerOptions<T>,
): ConsumeHandler<T> {
  return async (channel, message, signal): Promise<void> => {
    const { mode, rpc, workerOptions } = options ?? {};
    const input: QueueWorkerTask<T> = { channel, message };
    const native = mode === 'native';
    const outcome = await runWorker<
      QueueWorkerTask<T> | ModuleWorkerTask<QueueWorkerTask<T>>
    >({
      entry: native ? entry : moduleWorkerEntry,
      task: native
        ? input
        : {
            module: (typeof entry === 'string' ? pathToFileURL(entry) : entry)
              .href,
            input,
          },
      workerOptions:
        typeof workerOptions === 'function'
          ? () => workerOptions(channel, message)
          : workerOptions,
      signal,
      rpc,
      // Let the queue's existing shutdown grace period cover thread exit.
      abortTimeout: 0,
    });

    if (outcome.status === 'failed') throw outcome.error;
    if (outcome.status === 'interrupted') signal.throwIfAborted();
  };
}
