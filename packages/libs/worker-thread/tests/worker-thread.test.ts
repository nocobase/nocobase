import assert from 'node:assert/strict';
import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import { getEventListeners } from 'node:events';
import { relative } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import type { Worker } from 'node:worker_threads';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
} from 'vitest';

import {
  createWorkerRpc,
  defineWorker,
  runWorker,
  type WorkerRpc,
} from '../src/index.ts';

const entry = new URL('./worker-entry.mjs', import.meta.url);
const workerApi = JSON.stringify(
  new URL('../src/worker.ts', import.meta.url).href,
);
const bareWorker = `import(${workerApi}).then(({ defineWorker }) => defineWorker((task) => task));`;
const protocol = 'nocobase.worker-thread/birpc/1';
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

describe('runWorker', () => {
  it.each([
    ['file URL', entry],
    ['absolute path', fileURLToPath(entry)],
    ['relative path', './' + relative(process.cwd(), fileURLToPath(entry))],
    [
      'data URL',
      new URL(
        `data:text/javascript,${encodeURIComponent(
          `const { defineWorker } = await import(${workerApi}); defineWorker((task) => task);`,
        )}`,
      ),
    ],
  ])('runs an entry given as a %s', async (_name, input) => {
    expect(await runWorker({ entry: input, task: { value: 42 } })).toEqual({
      status: 'done',
      value: { value: 42 },
    });
  });

  it('runs inline code with eval enabled', async () => {
    expect(
      await runWorker({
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
    expect(await runWorker(options)).toEqual({ status: 'done', value: 1 });
    expect(await runWorker(options)).toEqual({ status: 'done', value: 2 });
    expect(buffers.map((buffer) => buffer.byteLength)).toEqual([0, 0]);
  });

  it('rejects static transfer lists before starting a thread', async () => {
    expect(
      await runWorker({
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
      expect(await runWorker({ entry, task, signal })).toEqual({
        status: 'done',
        value: 'result',
      });
      expect(getEventListeners(signal, 'abort')).toHaveLength(0);
    },
  );

  it('preserves business error details and nested causes', async () => {
    expect(await runWorker({ entry, task: 'error' })).toMatchObject({
      status: 'failed',
      error: {
        name: 'TypeError',
        message: 'Business failure',
        stack: expect.stringContaining('worker-entry.mjs'),
        code: 'E_CODE',
        cause: {
          name: 'Error',
          message: 'Underlying failure',
          code: 42,
          cause: { projectId: 'p1' },
        },
      },
    });
  });

  it('preserves the error and its code when the cause cannot be cloned', async () => {
    const outcome = await runWorker({
      entry,
      task: 'uncloneable-error-metadata',
    });
    expect(outcome).toMatchObject({
      status: 'failed',
      error: { message: 'Metadata failure', code: 'E_METADATA' },
    });
    if (outcome.status === 'failed')
      expect(outcome.error).not.toHaveProperty('cause');
  });

  it('preserves a cyclic error cause', async () => {
    const outcome = await runWorker({ entry, task: 'cyclic-error-cause' });
    expect(outcome).toMatchObject({
      status: 'failed',
      error: { message: 'Cyclic cause' },
    });
    if (outcome.status === 'failed')
      expect(outcome.error.cause).toBe(outcome.error);
  });

  it('settles when the task or result cannot be cloned', async () => {
    expect(await runWorker({ entry, task: () => {} })).toMatchObject({
      status: 'failed',
      error: { name: 'DataCloneError' },
    });
    expect(
      await runWorker({ entry, task: 'non-cloneable-result' }),
    ).toMatchObject({
      status: 'failed',
      error: { name: 'DataCloneError' },
    });
  });

  it.each([
    ['an invalid entry', 'invalid-path', undefined, 'TypeError'],
    ['a missing file', new URL('./missing.mjs', entry), undefined, 'Error'],
    ['a crash', 'throw new Error("Worker crash");', { eval: true }, 'Error'],
    ['an exit without a result', 'process.exit(0);', { eval: true }, 'Error'],
  ] as const)(
    'settles after %s',
    async (_name, input, workerOptions, errorName) => {
      const { signal } = new AbortController();
      const result = await runWorker({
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

  it('does not start a thread for a pre-aborted signal or an abort during option creation', async () => {
    const controller = new AbortController();
    expect(
      await runWorker({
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
      await runWorker({ entry, task: null, signal: controller.signal }),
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
      await runWorker({
        entry,
        task,
        signal: controller.signal,
        rpc: createWorkerRpc({
          ready: () => {
            controller.abort();
            return new Promise<never>(() => {});
          },
        }),
      }),
    ).toMatchObject(outcome);
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
  });

  it('times out an entry that never installs a handler', async () => {
    const { signal } = new AbortController();
    expect(
      await runWorker({
        entry: 'setInterval(() => {}, 60_000);',
        task: null,
        signal,
        workerOptions: { eval: true },
        startupTimeout: 50,
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'The worker did not complete its startup handshake.' },
    });
    expect(getEventListeners(signal, 'abort')).toHaveLength(0);
  });

  it('rejects use outside a Worker or duplicate installation', async () => {
    expect(() => defineWorker(() => {})).toThrow('must run in a worker');
    expect(
      await runWorker({
        entry: `import(${workerApi}).then(({ defineWorker }) => { defineWorker(() => {}); defineWorker(() => {}); });`,
        workerOptions: { eval: true },
        task: null,
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'defineWorker() can only be called once per worker.' },
    });
  });

  it.each([
    'undefined',
    "{ t: 'q', m: 'host:call', a: [], i: 1 }",
    "{ t: 's', i: 'id' }",
    "{ t: 's', i: 'id', e: { name: 'Error', message: 7 } }",
  ])('fails a malformed RPC packet %s', async (message) => {
    const code = `
      const { parentPort } = require('node:worker_threads');
      parentPort.on('message', () => parentPort.postMessage({ protocol: '${protocol}', message: ${message} }));
    `;
    expect(
      await runWorker({
        entry: code,
        workerOptions: { eval: true },
        task: null,
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'Invalid worker RPC message.' },
    });
  });

  it('retains host methods for compile-time compatibility checks', () => {
    interface RequiredHost {
      records: { load(id: string): Promise<number> };
    }
    interface SyncHost {
      records: { load(id: string): number };
    }
    type RequiredRpc = WorkerRpc<RequiredHost>;
    type HostOf<TRpc> = TRpc extends WorkerRpc<infer THost> ? THost : never;

    const matching = { records: { load: async (id: string) => id.length } };
    const sync = createWorkerRpc({
      records: { load: (id: string) => id.length },
    });
    const extended = { ...matching, settings: { currency: () => 'USD' } };
    const rpc = createWorkerRpc(extended);
    const wideParameter = createWorkerRpc({
      records: { load: async (id: string | number) => String(id).length },
    });
    function load(id: string): Promise<number>;
    function load(id: number): string;
    function load(id: string | number): Promise<number> | string {
      return typeof id === 'string' ? Promise.resolve(id.length) : String(id);
    }
    const overloaded = createWorkerRpc({ records: { load } });
    const overlapping: {
      load(id: string): number;
      load(id: 'fixed'): number;
    } = { load: (id) => id.length };
    const missing = createWorkerRpc({ records: {} });
    const narrowParameter = createWorkerRpc({
      records: {
        async load(id: 'fixed') {
          return id.length;
        },
      },
    });
    const wrongResult = createWorkerRpc({
      records: { load: (id: string) => id },
    });
    const wrongAsyncResult = createWorkerRpc({
      records: { load: async (id: string) => id },
    });

    expectTypeOf(createWorkerRpc(matching)).toExtend<RequiredRpc>();
    expectTypeOf(sync).toExtend<RequiredRpc>();
    expectTypeOf(createWorkerRpc(matching)).toExtend<WorkerRpc<SyncHost>>();
    expectTypeOf(rpc).toExtend<RequiredRpc>();
    expectTypeOf(wideParameter).toExtend<RequiredRpc>();
    expectTypeOf(overloaded).toExtend<RequiredRpc>();
    expectTypeOf(overloaded).toExtend<WorkerRpc<SyncHost>>();
    expectTypeOf(
      createWorkerRpc({ records: overlapping }),
    ).toExtend<RequiredRpc>();
    expectTypeOf<HostOf<typeof rpc>>().toEqualTypeOf<typeof extended>();
    expectTypeOf(rpc).toExtend<WorkerRpc>();
    expectTypeOf<WorkerRpc>().not.toExtend<RequiredRpc>();
    expectTypeOf(missing).not.toExtend<RequiredRpc>();
    expectTypeOf(narrowParameter).not.toExtend<RequiredRpc>();
    expectTypeOf(wrongResult).not.toExtend<RequiredRpc>();
    expectTypeOf(wrongAsyncResult).not.toExtend<WorkerRpc<SyncHost>>();
  });

  it('correlates out-of-order calls to distinct nested capabilities', async () => {
    let resolveFirst!: (value: string) => void;
    const first = new Promise<string>((resolve) => {
      resolveFirst = resolve;
    });
    const rpc = createWorkerRpc({
      deep: { rows: { load: (_id: string) => first } },
      'deep.rows': {
        load: (_id: string) => {
          void setImmediate().then(() => resolveFirst('one'));
          return 'two';
        },
      },
    });
    expect(await runWorker({ entry, task: 'requests', rpc })).toEqual({
      status: 'done',
      value: ['one', 'two'],
    });
  });

  it('separates progress from business methods with similar names', async () => {
    const progress: number[] = [];
    const rpc = createWorkerRpc({
      progress: { report: (percent: number) => percent + 1 },
    });
    expect(
      await runWorker({
        entry,
        task: 'report-progress',
        rpc,
        onProgress: (value: { percent: number }) => {
          progress.push(value.percent);
        },
      }),
    ).toEqual({ status: 'done', value: 101 });
    expect(progress).toEqual([100]);
  });

  it('reports rejected calls and clone failures for RPC arguments and replies', async () => {
    const rejected = createWorkerRpc({
      deep: {
        rows: {
          load: () => {
            throw Object.assign(
              new RangeError('Request failed', { cause: 'Host failure' }),
              {
                code: 'E_HOST',
              },
            );
          },
        },
      },
    });
    expect(
      await runWorker({ entry, task: 'request-error', rpc: rejected }),
    ).toMatchObject({
      status: 'failed',
      error: {
        name: 'RangeError',
        message: 'Request failed',
        code: 'E_HOST',
        cause: 'Host failure',
      },
    });
    const uncloneable = createWorkerRpc({
      deep: { rows: { load: () => () => {} } },
    });
    expect(
      await runWorker({ entry, task: 'request-error', rpc: uncloneable }),
    ).toMatchObject({
      status: 'failed',
      error: { name: 'DataCloneError' },
    });
    expect(await runWorker({ entry, task: 'request-clone-error' })).toEqual({
      status: 'done',
      value: 'DataCloneError',
    });
    expect(await runWorker({ entry, task: 'request-error' })).toMatchObject({
      status: 'failed',
      error: { message: 'This worker execution has no host RPC methods.' },
    });
    expect(
      await runWorker({ entry, task: 'unknown-method', rpc: rejected }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'Unknown worker RPC method deep.rows.constructor.' },
    });
    expect(await runWorker({ entry, task: 'throw-falsy' })).toMatchObject({
      status: 'failed',
      error: { message: 'undefined' },
    });
  });

  it('handles a rejected request the handler ignores', async () => {
    const rpc = createWorkerRpc({
      fail: () => {
        throw new Error('Ignored failure');
      },
      ready: () => {},
    });
    expect(
      await runWorker({ entry, task: 'unawaited-rejection', rpc }),
    ).toEqual({
      status: 'done',
      value: 'alive',
    });
  });

  it('times out host RPC and isolates a late reply from another execution', async () => {
    let resolveFirst!: (value: number) => void;
    const first = new Promise<number>((resolve) => {
      resolveFirst = resolve;
    });
    let calls = 0;
    const rpc = createWorkerRpc({
      ready: () => {
        calls += 1;
        if (calls > 1) {
          resolveFirst(1);
          return 2;
        }
        return first;
      },
    });
    expect(
      await runWorker({
        entry,
        task: 'blocked-request',
        rpc,
        workerOptions: { workerData: { rpcTimeout: 30 } },
      }),
    ).toMatchObject({
      status: 'failed',
      error: {
        message: expect.stringContaining('timeout on calling "host:call"'),
      },
    });
    expect(await runWorker({ entry, task: 'blocked-request', rpc })).toEqual({
      status: 'done',
      value: 2,
    });
  });

  it('shares a capability configuration across concurrent executions', async () => {
    let releaseFirst!: (value: number) => void;
    const firstReply = new Promise<number>((resolve) => {
      releaseFirst = resolve;
    });
    let calls = 0;
    const rpc = createWorkerRpc({
      ready: () => {
        calls += 1;
        if (calls === 1) return firstReply;
        releaseFirst(1);
        return 2;
      },
    });
    const results = await Promise.all([
      runWorker({ entry, task: 'blocked-request', rpc }),
      runWorker({ entry, task: 'blocked-request', rpc }),
    ]);
    expect(results).toEqual(
      expect.arrayContaining([
        { status: 'done', value: 1 },
        { status: 'done', value: 2 },
      ]),
    );
  });

  it('keeps the host event loop responsive during CPU work and forces an aborted thread to exit', async () => {
    const controller = new AbortController();
    const state = new Int32Array(new SharedArrayBuffer(8));
    let processed = false;
    const rpc = createWorkerRpc({
      ready: async () => {
        await setImmediate();
        processed = Atomics.load(state, 0) === 1;
        controller.abort();
      },
    });
    expect(
      await runWorker({
        entry,
        task: 'cpu-loop',
        workerOptions: { workerData: state },
        signal: controller.signal,
        abortTimeout: 25,
        taskTimeout: 2000,
        rpc,
      }),
    ).toEqual({ status: 'interrupted' });
    expect(processed).toBe(true);
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
  });

  it('treats an execution deadline as a failure and terminates a stuck thread', async () => {
    expect(
      await runWorker({
        entry,
        task: 'blocked-request',
        taskTimeout: 50,
        rpc: createWorkerRpc({ ready: () => new Promise<never>(() => {}) }),
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: 'The worker task timed out.' },
    });
  });

  it.each([
    ['default', 4],
    ['Calculator', 6],
    ['calculation', 8],
  ])(
    'loads and adapts a module export named %s inside the thread',
    async (exportName, value) => {
      const module = new URL('./module-fixture.mjs', import.meta.url).href;
      const code = `
      import(${workerApi}).then(({ defineModuleWorker }) => defineModuleWorker((value, input) => {
        if (typeof value === 'function') {
          return typeof value.prototype?.run === 'function' ? new value().run(input) : value(input);
        }
        return value.run(input);
      }));
    `;
      expect(
        await runWorker({
          entry: code,
          workerOptions: { eval: true },
          task: { module, exportName, input: 2 },
        }),
      ).toEqual({ status: 'done', value });
    },
  );

  it('reports module initialization failures', async () => {
    const code = `import(${workerApi}).then(({ defineModuleWorker }) => defineModuleWorker((value) => value));`;
    expect(
      await runWorker({
        entry: code,
        workerOptions: { eval: true },
        task: {
          module: new URL('./missing.mjs', import.meta.url).href,
          input: null,
        },
      }),
    ).toMatchObject({
      status: 'failed',
      error: { message: expect.stringContaining('missing.mjs') },
    });
  });
});
