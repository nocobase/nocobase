import { defineModuleWorker } from '@nocobase/worker-thread/worker';

import type { QueueWorkerTask, WorkerConsumeHandler } from './types.js';

defineModuleWorker<QueueWorkerTask, void>(
  async (exported, { channel, message }, context) => {
    if (typeof exported !== 'function') {
      throw new TypeError(
        'The queue Worker module must default export a consume function.',
      );
    }
    const consume = exported as WorkerConsumeHandler;
    await consume(channel, message, context.signal, context);
  },
);
