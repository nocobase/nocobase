import { addAbortListener } from 'node:events';
import { Worker } from 'node:worker_threads';

import type { ConsumeHandler, QueueWorkerOptions } from './types.js';

export function createWorkerHandler<T>(
  entry: string | URL,
  options?: QueueWorkerOptions<T>,
): ConsumeHandler<T> {
  return async (channel, message, signal): Promise<void> => {
    signal.throwIfAborted();
    const workerOptions = options?.workerOptions;
    const settings =
      typeof workerOptions === 'function'
        ? workerOptions(channel, message)
        : workerOptions;
    signal.throwIfAborted();

    const worker = new Worker(entry, settings);
    let cleanup: (() => void) | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        const onMessage = (reply: unknown): void => {
          if (
            typeof reply !== 'object' ||
            reply === null ||
            !('type' in reply)
          ) {
            return;
          }
          if (reply.type === 'nocobase:queue:completed') {
            resolve();
          } else if (reply.type === 'nocobase:queue:failed') {
            reject(
              new Error(
                'message' in reply && typeof reply.message === 'string'
                  ? reply.message
                  : 'The queue Worker reported a failure.',
              ),
            );
          }
        };
        const onExit = (code: number): void => {
          reject(
            new Error(
              `Queue Worker exited with code ${code} before reporting a result.`,
            ),
          );
        };
        worker
          .on('message', onMessage)
          .on('messageerror', reject)
          .on('error', reject)
          .on('exit', onExit);
        const abort = addAbortListener(signal, () => {
          const reason: unknown = signal.reason;
          reject(
            reason instanceof Error
              ? reason
              : new Error('The queue Worker was cancelled.', { cause: reason }),
          );
        });
        cleanup = () => {
          abort[Symbol.dispose]();
          worker
            .off('message', onMessage)
            .off('messageerror', reject)
            .off('error', reject)
            .off('exit', onExit);
        };
        worker.postMessage({ channel, message });
      });
    } finally {
      // Keep error listeners attached until exit, including during termination.
      try {
        await worker.terminate();
      } finally {
        cleanup?.();
      }
    }
    signal.throwIfAborted();
  };
}
