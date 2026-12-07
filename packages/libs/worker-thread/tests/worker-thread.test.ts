import assert from 'node:assert/strict';
import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import { getEventListeners } from 'node:events';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Worker } from 'node:worker_threads';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runWorkerTask } from '../src/index.js';
import { WORKER_TASK_PROTOCOL } from '../src/worker.ts';

const entry = new URL('./worker-entry.mjs', import.meta.url);
const protocol = JSON.stringify(WORKER_TASK_PROTOCOL);
const bareWorker = `
  const { parentPort } = require('node:worker_threads');
  parentPort.once('message', ({ task }) => {
    parentPort.postMessage({ protocol: ${protocol}, type: 'done', value: task });
  });
`;
const live = new Set<Worker>();
const workers = new Set<Worker>();

function track(message: unknown): void {
  const { worker } = message as { worker: Worker };
  live.add(worker);
  workers.add(worker);
  worker.once('exit', () => live.delete(worker));
}

beforeEach(() => subscribe('worker_threads', track));

afterEach(async () => {
  unsubscribe('worker_threads', track);
  const leaked = live.size;
  await Promise.all([...live].map((worker) => worker.terminate()));
  assert.equal(leaked, 0, 'A worker outlived its execution.');
  for (const worker of workers) {
    for (const event of ['exit', 'error', 'message', 'messageerror']) {
      assert.equal(
        worker.listenerCount(event),
        0,
        `Worker retained a ${event} listener.`,
      );
    }
  }
  workers.clear();
});

describe('runWorkerTask', () => {
  it.each([
    ['file URL', entry],
    ['absolute path', fileURLToPath(entry)],
    ['relative path', './' + relative(process.cwd(), fileURLToPath(entry))],
    [
      'data URL',
      new URL(
        `data:text/javascript,${encodeURIComponent(
          bareWorker.replace(
            "const { parentPort } = require('node:worker_threads');",
            "import { parentPort } from 'node:worker_threads';",
          ),
        )}`,
      ),
    ],
  ])('runs an entry given as a %s', async (_name, input) => {
    expect(await runWorkerTask({ entry: input, task: { value: 42 } })).toEqual({
      status: 'done',
      value: { value: 42 },
    });
  });

  it('runs inline code with eval enabled', async () => {
    expect(
      await runWorkerTask({
        entry: bareWorker,
        workerOptions: { eval: true },
        task: undefined,
      }),
    ).toEqual({ status: 'done', value: undefined });
    expect(workers.size).toBe(1);
  });

  it('uses a fresh transfer list for every run', async () => {
    const buffers: ArrayBuffer[] = [];
    const options = {
      entry,
      task: 'transfer',
      workerOptions: () => {
        const buffer = new ArrayBuffer(1);
        buffers.push(buffer);
        new Uint8Array(buffer)[0] = buffers.length;
        return { workerData: { buffer }, transferList: [buffer] };
      },
    };
    expect(await runWorkerTask(options)).toEqual({ status: 'done', value: 1 });
    expect(await runWorkerTask(options)).toEqual({ status: 'done', value: 2 });
    expect(buffers.map((buffer) => buffer.byteLength)).toEqual([0, 0]);
  });

  it('rejects static transfer lists before starting a thread', async () => {
    expect(
      await runWorkerTask({
        entry,
        task: 'transfer',
        workerOptions: { transferList: [] },
      }),
    ).toMatchObject({
      status: 'failed',
      error: {
        name: 'TypeError',
        message: expect.stringContaining('transferList'),
      },
    });
    expect(workers.size).toBe(0);
  });

  it.each(['custom-message', 'open-handle'])(
    'returns the result and cleans up after %s',
    async (task) => {
      const { signal } = new AbortController();
      expect(await runWorkerTask({ entry, task, signal })).toEqual({
        status: 'done',
        value: 'result',
      });
      expect(getEventListeners(signal, 'abort')).toHaveLength(0);
    },
  );

  it('preserves the business error name, message and stack', async () => {
    expect(await runWorkerTask({ entry, task: 'error' })).toMatchObject({
      status: 'failed',
      error: {
        name: 'TypeError',
        message: 'Business failure',
        stack: expect.stringContaining('worker-entry.mjs'),
      },
    });
  });

  it('settles when the task or result cannot be cloned', async () => {
    expect(await runWorkerTask({ entry, task: () => {} })).toMatchObject({
      status: 'failed',
      error: { message: 'The worker could not receive its task.' },
    });
    expect(
      await runWorkerTask({ entry, task: 'non-cloneable-result' }),
    ).toMatchObject({
      status: 'failed',
      error: { name: 'DataCloneError' },
    });
  });

  it.each([
    ['an invalid entry', 'invalid-path', undefined, 'TypeError'],
    ['a missing file', new URL('./missing.mjs', entry), undefined, 'Error'],
    ['a crash', 'throw new Error("Worker crash");', { eval: true }, 'Error'],
    [
      'an exit without a result',
      'process.exit(0);',
      { eval: true },
      'WorkerExitError',
    ],
  ] as const)(
    'settles after %s',
    async (_name, input, workerOptions, errorName) => {
      const { signal } = new AbortController();
      const result = await runWorkerTask({
        entry: input,
        task: null,
        workerOptions,
        signal,
      });
      expect(result).toMatchObject({
        status: 'failed',
        error: { name: errorName },
      });
      expect(getEventListeners(signal, 'abort')).toHaveLength(0);
    },
  );

  it.each([
    "{ type: 'done' }",
    "{ type: 'fail', error: { name: 'Error', message: 'failure', stack: 7 } }",
    "{ type: 'fail', error: { name: 'Error', message: 'failure' }, interrupted: 'true' }",
    "{ type: 'request', id: 0, request: 'invalid' }",
    '{ type: {} }',
  ])('fails a malformed protocol message %s', async (fields) => {
    const code = `
      const { parentPort } = require('node:worker_threads');
      parentPort.on('message', () => parentPort.postMessage({ protocol: ${protocol}, ...${fields} }));
    `;
    expect(
      await runWorkerTask({
        entry: code,
        workerOptions: { eval: true },
        task: null,
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'The worker sent an invalid protocol message.' },
    });
  });

  it('correlates requests with their replies even when the replies arrive out of order', async () => {
    let resolveFirst!: (value: string) => void;
    const first = new Promise<string>((resolve) => {
      resolveFirst = resolve;
    });
    expect(
      await runWorkerTask({
        entry,
        task: 'requests',
        onRequest: (request) => {
          if (request === 'first') return first;
          queueMicrotask(() => resolveFirst('one'));
          return 'two';
        },
      }),
    ).toEqual({ status: 'done', value: ['one', 'two'] });
  });

  it('reports rejected requests and uncloneable request or response values', async () => {
    expect(
      await runWorkerTask({
        entry,
        task: 'request-error',
        onRequest: () => {
          throw new RangeError('Request failed');
        },
      }),
    ).toMatchObject({
      status: 'failed',
      error: { name: 'RangeError', message: 'Request failed' },
    });
    expect(
      await runWorkerTask({
        entry,
        task: 'request-error',
        onRequest: () => () => {},
      }),
    ).toMatchObject({ status: 'failed', error: { name: 'DataCloneError' } });
    expect(
      await runWorkerTask({
        entry,
        task: 'request-clone-error',
      }),
    ).toEqual({ status: 'done', value: 'DataCloneError' });
    expect(
      await runWorkerTask({
        entry,
        task: 'request-error',
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'This worker task does not handle requests.' },
    });
  });

  it('does not start a thread for a pre-aborted signal or an abort during option creation', async () => {
    const controller = new AbortController();
    expect(
      await runWorkerTask({
        entry,
        task: null,
        signal: controller.signal,
        workerOptions: () => {
          controller.abort();
          return {};
        },
      }),
    ).toEqual({ status: 'interrupted' });
    expect(
      await runWorkerTask({ entry, task: null, signal: controller.signal }),
    ).toEqual({ status: 'interrupted' });
    expect(workers.size).toBe(0);
  });

  it.each([
    ['cooperative', { status: 'interrupted' }],
    ['finish-after-abort', { status: 'done', value: 'finished' }],
    [
      'fail-after-abort',
      {
        status: 'failed',
        error: { name: 'AbortError', message: 'Business timeout' },
      },
    ],
    ['blocked-request', { status: 'interrupted' }],
    ['unawaited-request', { status: 'interrupted' }],
  ])('settles the %s worker after cancellation', async (task, outcome) => {
    const controller = new AbortController();
    expect(
      await runWorkerTask({
        entry,
        task,
        signal: controller.signal,
        onRequest: () => {
          controller.abort();
          return new Promise<never>(() => {});
        },
      }),
    ).toMatchObject(outcome);
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
  });

  it('terminates an unresponsive thread when the abort timeout expires', async () => {
    const controller = new AbortController();
    const code = `
      const { parentPort } = require('node:worker_threads');
      parentPort.once('message', () => {
        parentPort.postMessage({ protocol: ${protocol}, type: 'request', id: 1, request: 'ready' });
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
      });
    `;
    expect(
      await runWorkerTask({
        entry: code,
        task: null,
        workerOptions: { eval: true },
        signal: controller.signal,
        abortTimeout: 25,
        onRequest: () => controller.abort(),
      }),
    ).toEqual({ status: 'interrupted' });
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
  });
});
