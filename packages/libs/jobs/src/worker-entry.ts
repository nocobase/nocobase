// The Worker entry for module-mode `createWorker`. It loads the declaring
// module again in this thread, so nothing is shared with the main thread's
// copy of the class or object.
import { defineModuleWorker } from '@nocobase/worker-thread/worker';

import type { WorkerTaskInput } from './worker.js';

defineModuleWorker<WorkerTaskInput, undefined, object, number>(
  async (exported, input, { signal, host, reportProgress }) => {
    if (input.kind === 'job') {
      const { kind: _kind, payload, ...base } = input;
      if (typeof exported !== 'function') {
        throw new TypeError('The worker module no longer exports a WorkerJob.');
      }
      const job = new (exported as new (payload: unknown) => object)(payload);
      // Read from the instance: `execute` may be a method or a class field.
      const execute: unknown = (job as { execute?: unknown }).execute;
      if (typeof execute !== 'function') {
        throw new TypeError('A WorkerJob must implement execute.');
      }
      await (execute as (...args: unknown[]) => Promise<void>).call(
        job,
        { ...base, signal, reportProgress },
        { host },
      );
      return undefined;
    }

    const { payload, jobId, jobName, scheduledAt, runAt, nextRunAt } = input;
    if (
      typeof exported !== 'object' ||
      exported === null ||
      !('execute' in exported) ||
      typeof exported.execute !== 'function'
    ) {
      throw new TypeError(
        'The worker module no longer exports a WorkerScheduleJob.',
      );
    }
    // `this` is the declared object with the name and payload of the
    // registered job, which a copy of the declaration may have changed.
    const self: unknown = Object.create(exported, {
      name: { value: jobName, enumerable: true },
      payload: { value: payload, enumerable: true },
    });
    await (exported.execute as (...args: unknown[]) => Promise<void>).call(
      self,
      {
        jobId,
        trigger: input.trigger,
        scheduledAt,
        runAt,
        ...(nextRunAt ? { nextRunAt } : {}),
        signal,
      },
      { host },
    );
    return undefined;
  },
);
