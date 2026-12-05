import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import { expect, expectTypeOf, it, vi } from 'vitest';

import { createQueueService, type ConsumeHandler } from '../../src/index.js';
import { waitFor } from '../contract/queue-contract.js';

const queue = createQueueService(undefined, {
  appName: 'test',
  storagePath: '/nonexistent',
});
const fixture = new URL('../fixtures/worker.mjs', import.meta.url);
const filename = fileURLToPath(fixture);
const dataUrl = new URL(
  `data:text/javascript;base64,${readFileSync(fixture).toString('base64')}`,
);

it.each([
  ['relative path', `./${path.relative(process.cwd(), filename)}`],
  ['absolute path', filename],
  ['file URL', fixture],
  ['data URL', dataUrl],
] as const)('runs a Worker from a %s', async (_kind, entry) => {
  const handler = queue.createWorker<{ id: number }>(entry, {
    workerOptions: { workerData: 7 },
  });
  await expect(
    handler('report', { id: 42 }, new AbortController().signal),
  ).resolves.toBeUndefined();
});

it('uses fresh native options per run and releases the Worker and abort listener', async () => {
  const terminate = vi.spyOn(Worker.prototype, 'terminate');
  const buffers: ArrayBuffer[] = [];
  const signal = new AbortController().signal;
  const handler = queue.createWorker(
    `
      const { parentPort, workerData } = require('node:worker_threads');
      parentPort.once('message', ({ channel, message }) => {
        if (new Uint8Array(workerData)[0] !== message.id || process.env.QUEUE_TEST !== channel) {
          throw new Error('Unexpected Worker task or options.');
        }
        setInterval(() => {}, 1000);
        parentPort.postMessage({ type: 'nocobase:queue:completed' });
      });
    `,
    {
      workerOptions: (channel, message: { id: number }) => {
        const data = new Uint8Array([message.id]);
        buffers.push(data.buffer);
        return {
          eval: true,
          env: { QUEUE_TEST: channel },
          workerData: data.buffer,
          transferList: [data.buffer],
        };
      },
    },
  );
  expectTypeOf(handler).toEqualTypeOf<ConsumeHandler<{ id: number }>>();
  expect(buffers).toHaveLength(0);
  try {
    await handler('first', { id: 1 }, signal);
    await handler('second', { id: 2 }, signal);
    expect(buffers.map((buffer) => buffer.byteLength)).toEqual([0, 0]);
    expect(terminate.mock.contexts).toHaveLength(2);
    for (const worker of terminate.mock.contexts) {
      expect(worker.threadId).toBe(-1);
      expect(worker.listenerCount('error')).toBe(0);
      expect(worker.listenerCount('message')).toBe(0);
    }
    expect(getEventListeners(signal, 'abort')).toHaveLength(0);
  } finally {
    terminate.mockRestore();
  }
});

it('handles a host event while a CPU-bound Worker is running', async () => {
  const state = new Int32Array(new SharedArrayBuffer(8));
  const controller = new AbortController();
  const handler = queue.createWorker(
    `
      const { parentPort, workerData } = require('node:worker_threads');
      parentPort.once('message', () => {
        Atomics.store(workerData, 0, 1);
        while (Atomics.load(workerData, 1) === 0) {}
        Atomics.store(workerData, 0, 2);
        parentPort.postMessage({ type: 'nocobase:queue:completed' });
      });
    `,
    { workerOptions: { eval: true, workerData: state } },
  );
  const running = handler('report', {}, controller.signal);
  try {
    await Promise.race([waitFor(() => Atomics.load(state, 0) === 1), running]);
    await setImmediate();
    expect(Atomics.load(state, 0)).toBe(1);
    Atomics.store(state, 1, 1);
    await running;
    expect(Atomics.load(state, 0)).toBe(2);
  } finally {
    controller.abort();
    await running.catch(() => undefined);
  }
});

it.each([
  ['invalid path', 'missing.mjs', false, /absolute|relative/u],
  ['missing file', './missing.mjs', false, /Cannot find module/u],
  [
    'uncaught error',
    'throw new Error("worker failed")',
    true,
    /worker failed/u,
  ],
  [
    'reported failure',
    'require("node:worker_threads").parentPort.postMessage({ type: "nocobase:queue:failed", message: "bad report" })',
    true,
    /bad report/u,
  ],
  [
    'ordinary message and a zero exit code',
    'require("node:worker_threads").parentPort.postMessage({ type: "completed" })',
    true,
    /code 0 before reporting a result/u,
  ],
  [
    'nonzero exit code',
    'process.exit(3)',
    true,
    /code 3 before reporting a result/u,
  ],
] as const)('rejects on %s', async (_kind, entry, evaluate, error) => {
  const signal = new AbortController().signal;
  const handler = queue.createWorker(entry, {
    workerOptions: { eval: evaluate },
  });
  await expect(handler('report', {}, signal)).rejects.toThrow(error);
  expect(getEventListeners(signal, 'abort')).toHaveLength(0);
});

it('does not create native options when the job is already cancelled', async () => {
  const reason = new Error('Cancelled before dispatch');
  const workerOptions = vi.fn(() => ({ eval: true }));
  const handler = queue.createWorker('for (;;) {}', { workerOptions });
  await expect(handler('report', {}, AbortSignal.abort(reason))).rejects.toBe(
    reason,
  );
  expect(workerOptions).not.toHaveBeenCalled();
});
