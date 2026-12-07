import { once } from 'node:events';
import { setImmediate, setTimeout } from 'node:timers/promises';
import { parentPort, workerData } from 'node:worker_threads';

import { defineWorker } from '../src/worker.ts';

defineWorker(
  async (task, { host, reportProgress, signal }) => {
    switch (task) {
      case 'custom-message':
        parentPort.postMessage({ type: 'done', value: 'custom' });
        parentPort.postMessage({
          protocol: 'nocobase.worker-thread/birpc/future',
          message: { t: 's', r: 'future' },
        });
        return 'result';
      case 'open-handle':
        setInterval(() => {}, 60_000);
        return 'result';
      case 'transfer':
        return new Uint8Array(workerData.buffer)[0];
      case 'error':
        throw Object.assign(
          new TypeError('Business failure', {
            cause: Object.assign(
              new Error('Underlying failure', {
                cause: { projectId: 'p1' },
              }),
              { code: 42 },
            ),
          }),
          { code: 'E_CODE' },
        );
      case 'uncloneable-error-metadata':
        throw Object.assign(
          new Error('Metadata failure', { cause: () => {} }),
          {
            code: 'E_METADATA',
          },
        );
      case 'cyclic-error-cause': {
        const error = new Error('Cyclic cause');
        error.cause = error;
        throw error;
      }
      case 'throw-falsy':
        throw undefined;
      case 'non-cloneable-result':
        return () => {};
      case 'requests':
        return Promise.all([
          host.deep.rows.load('first'),
          host['deep.rows'].load('second'),
        ]);
      case 'request-error':
        return host.deep.rows.load('first');
      case 'unknown-method':
        return host.deep.rows.constructor();
      case 'request-clone-error':
        try {
          await host.deep.rows.load(() => {});
        } catch (error) {
          return error.name;
        }
        throw new Error('Expected a clone error.');
      case 'report-progress':
        await reportProgress({ percent: 100 });
        return host.progress.report(100);
      case 'cooperative':
      case 'finish-after-abort':
      case 'fail-after-abort': {
        const waiting = setTimeout(60_000, undefined, { signal }).catch(
          (error) => {
            if (task === 'finish-after-abort') return 'finished';
            if (task === 'fail-after-abort')
              throw new DOMException('Business timeout', 'AbortError');
            throw error;
          },
        );
        void host.ready();
        return waiting;
      }
      case 'unawaited-request':
        void host.ready();
        await once(signal, 'abort');
        // Give Node a turn to report an unhandled rejection before the handler exits.
        await setImmediate();
        signal.throwIfAborted();
        return;
      case 'unawaited-rejection':
        void host.fail();
        await host.ready();
        await setImmediate();
        return 'alive';
      case 'blocked-request':
        return host.ready();
      case 'cpu-loop':
        Atomics.store(workerData, 0, 1);
        void host.ready();
        // The Worker event loop stays blocked until the host terminates the thread.
        for (;;) {
          Atomics.add(workerData, 1, 1);
        }
      default:
        return task;
    }
  },
  { rpcTimeout: workerData?.rpcTimeout },
);
