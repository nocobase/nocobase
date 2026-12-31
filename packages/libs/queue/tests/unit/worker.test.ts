import { getEventListeners } from 'node:events';
import path from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import { createWorkerRpc } from '@nocobase/worker-thread';
import { expect, expectTypeOf, it, vi } from 'vitest';

import {
  createQueueService,
  type ConsumeHandler,
  type WorkerConsumeHandler,
} from '../../src/index.js';
import { deferred, waitFor } from '../contract/queue-contract.js';

const queue = createQueueService(undefined, {
  appName: 'test',
  storagePath: '/nonexistent',
});
const fixture = new URL('../fixtures/worker.mjs', import.meta.url);
const nativeFixture = new URL('../fixtures/native-worker.mjs', import.meta.url);
const filename = fileURLToPath(nativeFixture);
const loadFixture = `import(${JSON.stringify(nativeFixture.href)})`;
const dataUrl = new URL(
  `data:text/javascript,${encodeURIComponent(loadFixture)}`,
);

it.each([
  ['relative path', `./${path.relative(process.cwd(), filename)}`],
  ['absolute path', filename],
  ['file URL', nativeFixture],
  ['data URL', dataUrl],
] as const)('runs a native Worker from a %s', async (_kind, entry) => {
  const handler = queue.createWorker<{ id: number }>(entry, {
    mode: 'native',
    workerOptions: { workerData: { expected: { channel: 'report', id: 42 } } },
  });
  await expect(
    handler('report', { id: 42 }, new AbortController().signal),
  ).resolves.toBeUndefined();
});

it('uses fresh native options per run and releases the Worker and abort listener', async () => {
  const terminate = vi.spyOn(Worker.prototype, 'terminate');
  const buffers: ArrayBuffer[] = [];
  const signal = new AbortController().signal;
  const handler = queue.createWorker(loadFixture, {
    mode: 'native',
    workerOptions: (channel, message: { id: number }) => {
      const data = new Uint8Array([message.id]);
      buffers.push(data.buffer);
      return {
        eval: true,
        env: { QUEUE_TEST: channel },
        workerData: { mode: 'transfer', buffer: data.buffer },
        transferList: [data.buffer],
      };
    },
  });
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
  const handler = queue.createWorker(fixture, {
    workerOptions: { workerData: { mode: 'cpu', state } },
  });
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
    mode: 'native',
    workerOptions: { eval: evaluate },
  });
  await expect(handler('report', {}, signal)).rejects.toThrow(error);
  expect(getEventListeners(signal, 'abort')).toHaveLength(0);
});

it('does not create native options when the job is already cancelled', async () => {
  const reason = new Error('Cancelled before dispatch');
  const workerOptions = vi.fn(() => ({ eval: true }));
  const handler = queue.createWorker('for (;;) {}', {
    mode: 'native',
    workerOptions,
  });
  await expect(handler('report', {}, AbortSignal.abort(reason))).rejects.toBe(
    reason,
  );
  expect(workerOptions).not.toHaveBeenCalled();
});

it.each([
  ['relative path', path.relative(process.cwd(), fileURLToPath(fixture))],
  ['absolute path', fileURLToPath(fixture)],
  ['file URL', fixture],
] as const)('adapts a default consumer from a %s', async (_kind, entry) => {
  type Consumer = WorkerConsumeHandler<{ id: number }>;
  const handler = queue.createWorker<Consumer>(entry, {
    workerOptions: (_channel, message) => ({
      workerData: { expected: { channel: 'report', id: message.id } },
    }),
  });
  expectTypeOf(handler).toEqualTypeOf<ConsumeHandler<{ id: number }>>();
  await handler('report', { id: 42 }, new AbortController().signal);
});

it.each([
  [
    'missing default export',
    'export const consume = async () => {}',
    /no export named "default"/u,
  ],
  [
    'nonfunction default export',
    'export default {}',
    /must default export a consume function/u,
  ],
] as const)('fails on dispatch for a %s', async (_kind, source, error) => {
  const entry = new URL(`data:text/javascript,${encodeURIComponent(source)}`);
  const handler = queue.createWorker(entry);
  await expect(
    handler('report', {}, new AbortController().signal),
  ).rejects.toThrow(error);
});

it('runs a consumer that only declares the parameters it uses', async () => {
  const entry = new URL('data:text/javascript,export default async () => {}');
  const handler = queue.createWorker<() => Promise<void>>(entry);
  expectTypeOf(handler).toEqualTypeOf<ConsumeHandler>();
  await handler('report', {}, new AbortController().signal);
});

it('exposes the shared RPC capabilities in native mode', async () => {
  const save = vi.fn();
  const load = vi.fn((id: number) => ({ id }));
  const handler = queue.createWorker<{ id: number }>(nativeFixture, {
    mode: 'native',
    rpc: createWorkerRpc({ reports: { load }, results: { save } }),
    workerOptions: { workerData: { mode: 'rpc' } },
  });
  await handler('report', { id: 42 }, new AbortController().signal);
  expect(load).toHaveBeenCalledExactlyOnceWith(42);
  expect(save).toHaveBeenCalledExactlyOnceWith('report', { id: 42 });
});

it('releases the Worker on cancel while an already-started host operation can finish', async () => {
  const loading = deferred();
  const release = deferred();
  const loaded = deferred();
  const save = vi.fn();
  const controller = new AbortController();
  const reason = new Error('The report was canceled.');
  const handler = queue.createWorker(fixture, {
    workerOptions: { workerData: { mode: 'rpc' } },
    rpc: createWorkerRpc({
      reports: {
        async load(id: number) {
          loading.resolve();
          await release.promise;
          loaded.resolve();
          return { id };
        },
      },
      results: { save },
    }),
  });
  const running = handler('report', { id: 42 }, controller.signal);
  try {
    await Promise.race([loading.promise, running]);
    controller.abort(reason);
    await expect(running).rejects.toBe(reason);
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
    release.resolve();
    await loaded.promise;
    expect(save).not.toHaveBeenCalled();
  } finally {
    controller.abort(reason);
    release.resolve();
    await running.catch(() => undefined);
  }
});

it('propagates a serialized failure from the worker handler', async () => {
  const handler = queue.createWorker(fixture, {
    workerOptions: { workerData: { mode: 'retry', attempt: 1 } },
  });
  await expect(
    handler('report', {}, new AbortController().signal),
  ).rejects.toMatchObject({
    name: 'RangeError',
    message: 'Retry this report.',
  });
});
