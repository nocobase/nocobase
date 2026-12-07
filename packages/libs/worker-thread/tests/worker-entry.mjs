import { once } from 'node:events';
import { setImmediate, setTimeout } from 'node:timers/promises';
import { parentPort, workerData } from 'node:worker_threads';

import { serveWorkerTask } from '../src/worker.ts';

serveWorkerTask(async (task, { request, signal }) => {
  switch (task) {
    case 'custom-message':
      parentPort.postMessage({ type: 'done', value: 'custom' });
      parentPort.postMessage({
        protocol: 'nocobase.worker-task/2',
        type: 'done',
        value: 'future',
      });
      return 'result';
    case 'open-handle':
      setInterval(() => {}, 60_000);
      return 'result';
    case 'transfer':
      return new Uint8Array(workerData.buffer)[0];
    case 'error':
      throw new TypeError('Business failure');
    case 'non-cloneable-result':
      return () => {};
    case 'requests':
      return Promise.all([request('first'), request('second')]);
    case 'request-error':
      return request('first');
    case 'request-clone-error':
      try {
        await request(() => {});
      } catch (error) {
        return error.name;
      }
      throw new Error('Expected a clone error.');
    case 'cooperative':
    case 'finish-after-abort':
    case 'fail-after-abort': {
      // Register the timer before notifying the host to cancel.
      const waiting = setTimeout(60_000, undefined, { signal }).catch(
        (error) => {
          if (task === 'finish-after-abort') return 'finished';
          if (task === 'fail-after-abort')
            throw new DOMException('Business timeout', 'AbortError');
          throw error;
        },
      );
      void request('ready').catch(() => {});
      return waiting;
    }
    case 'unawaited-request':
      void request('ready');
      await once(signal, 'abort');
      // Give Node a turn to report an unhandled rejection before the handler exits.
      await setImmediate();
      signal.throwIfAborted();
      return;
    case 'blocked-request':
      return request('ready');
    default:
      return task;
  }
});
