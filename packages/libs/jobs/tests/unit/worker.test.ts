import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import { getEventListeners } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  MessageChannel,
  type MessagePort,
  type Worker,
} from 'node:worker_threads';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
} from 'vitest';

import {
  createJobExecutorService,
  Job,
  JobInterruptedError,
  type JobClass,
  type JobEvent,
  type JobExecutionContext,
  type JobWorkerTaskInput,
  type ManagedJobExecutorService,
  type ScheduleEvent,
  type ScheduleJob,
  type WorkerTaskInput,
} from '../../src/index.js';

const entry = fileURLToPath(
  new URL('../fixtures/worker-entry.mjs', import.meta.url),
);

interface Payload {
  readonly action?: string;
  readonly ms?: number;
  readonly failUntil?: number;
}

interface Seen {
  readonly kind: string;
  readonly jobId: string;
  readonly jobName: string;
  readonly attempt?: number;
  readonly payload: Payload;
  readonly token: number;
}

let directory: string;
const services: ManagedJobExecutorService[] = [];
const live = new Set<Worker>();
let created = 0;
const track = (message: unknown): void => {
  const { worker } = message as { worker: Worker };
  created += 1;
  live.add(worker);
  worker.once('exit', () => live.delete(worker));
};

beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), 'jobs-worker-'));
  created = 0;
  subscribe('worker_threads', track);
});

afterEach(async () => {
  await Promise.allSettled(
    services.splice(0).map((service) => service.shutdown()),
  );
  unsubscribe('worker_threads', track);
  // Every execution settles only after its thread has exited.
  const leaked = live.size;
  live.clear();
  await rm(directory, { recursive: true, force: true });
  if (leaked > 0)
    throw new Error(`${leaked} worker threads outlived their executions.`);
});

function service(attempts = 1, concurrency = 1): ManagedJobExecutorService {
  const subject = createJobExecutorService(
    {
      default: 'm',
      backends: { m: { adapter: 'memory', attempts, concurrency } },
    },
    { appName: 'test', storagePath: directory },
  );
  services.push(subject);
  return subject;
}

/** Gives each execution a fresh transferred port and collects what it reports. */
function reporting(): {
  seen: Seen[];
  workerOptions: (task: WorkerTaskInput<Payload>) => {
    workerData: { port: MessagePort; token: number };
    transferList: MessagePort[];
  };
} {
  const seen: Seen[] = [];
  let token = 0;
  return {
    seen,
    workerOptions: () => {
      const { port1, port2 } = new MessageChannel();
      port1.once('message', (message: Seen) => {
        seen.push(message);
        port1.close();
      });
      token += 1;
      return {
        workerData: { port: port2, token },
        transferList: [port2],
      };
    },
  };
}

function context(
  overrides: Partial<JobExecutionContext> = {},
): JobExecutionContext {
  return {
    jobId: 'job-1',
    jobName: 'report',
    enqueuedAt: new Date(),
    runAt: new Date(),
    attempt: 1,
    signal: new AbortController().signal,
    reportProgress: () => Promise.resolve(),
    ...overrides,
  };
}

function settled(events: JobEvent[], count: number): Promise<void> {
  return expect
    .poll(
      () =>
        events.filter(({ name }) => name === 'JobEnd' || name === 'JobError')
          .length,
      { timeout: 10_000 },
    )
    .toBe(count) as Promise<void>;
}

describe('createWorker', () => {
  it('returns a job class or a schedule job by type, starting no thread', () => {
    const { createWorker } = service();
    const ReportJob = createWorker<Payload>(entry, {
      type: 'job',
      name: 'report',
    });
    expectTypeOf(ReportJob).toEqualTypeOf<JobClass<Payload>>();
    expect(ReportJob.jobName).toBe('report');
    expect(Object.hasOwn(ReportJob, 'jobName')).toBe(true);
    expect(() => {
      (ReportJob as { jobName: string }).jobName = 'renamed';
    }).toThrow(TypeError);
    expect(new ReportJob({ ms: 1 })).toBeInstanceOf(Job);

    const schedule = createWorker(entry, {
      type: 'schedule',
      name: 'daily-report',
      options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
      payload: { ms: 1 },
    });
    expectTypeOf(schedule).toEqualTypeOf<ScheduleJob<{ ms: number }>>();
    expect(schedule).toMatchObject({
      name: 'daily-report',
      options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
      payload: { ms: 1 },
    });
    expect(created).toBe(0);
  });

  it('rejects invalid adapters when they are created', () => {
    const { createWorker } = service();
    const { port2 } = new MessageChannel();
    expect(() =>
      createWorker(entry, {
        type: 'job',
        name: 'report',
        workerOptions: { workerData: port2, transferList: [port2] },
      }),
    ).toThrow(/transferList/u);
    port2.close();
    expect(() => createWorker(entry, { type: 'job', name: 'a b' })).toThrow(
      /jobName/u,
    );
    expect(() =>
      createWorker(entry, {
        type: 'schedule',
        name: 'a:b',
        options: { every: 1000 },
        payload: null,
      }),
    ).toThrow(/without ":"/u);
    expect(() =>
      createWorker(entry, {
        type: 'job',
        name: 'report',
        abortTimeout: -1,
      }),
    ).toThrow(RangeError);
    expect(() =>
      createWorker(entry, { type: 'other', name: 'report' } as never),
    ).toThrow(/type/u);
  });

  it('accepts every entry form native Worker accepts', async () => {
    const { createWorker } = service();
    const code = (module: boolean): string =>
      `${module ? "import { parentPort } from 'node:worker_threads';" : "const { parentPort } = require('node:worker_threads');"}
      parentPort.on('message', (message) => {
        if (message.type === 'run') parentPort.postMessage({ protocol: 'nocobase.worker-task/1', type: 'done', value: undefined });
      });`;
    const entries: [string | URL, object][] = [
      [entry, {}],
      [path.relative(process.cwd(), entry).replace(/^(?!\.)/u, './'), {}],
      [pathToFileURL(entry), {}],
      [code(false), { eval: true }],
      [new URL(`data:text/javascript,${encodeURIComponent(code(true))}`), {}],
    ];
    for (const [form, workerOptions] of entries) {
      const Adapter = createWorker<Payload>(form, {
        type: 'job',
        name: 'form',
        workerOptions,
      });
      await expect(
        new Adapter({ ms: 1 }).execute(context()),
      ).resolves.toBeUndefined();
    }
    expect(created).toBe(entries.length);
  });

  it('runs CPU work off the main thread with payload, context and progress', async () => {
    const { createWorker, getJobExecutor } = service();
    const { seen, workerOptions } = reporting();
    const ReportJob = createWorker<Payload>(entry, {
      type: 'job',
      name: 'report',
      workerOptions,
    });
    const executor = getJobExecutor('scope');
    const events: JobEvent[] = [];
    executor.subscribe((event) => {
      events.push(event);
    });
    executor.registerJob(ReportJob);
    await executor.setup();

    let ticks = 0;
    const interval = setInterval(() => (ticks += 1), 10);
    try {
      const first = await executor.addJob(
        new ReportJob({ action: 'progress', ms: 300 }),
      );
      const second = await executor.addJob(new ReportJob({ ms: 1 }));
      await settled(events, 2);
      // The main thread kept running timers through 600 ms of spinning.
      expect(ticks).toBeGreaterThan(20);
      expect(
        events.map((event) => [
          event.jobId,
          event.name,
          'progress' in event ? event.progress : undefined,
        ]),
      ).toEqual([
        [first.jobId, 'JobStart', undefined],
        [first.jobId, 'JobProgress', 50],
        [first.jobId, 'JobProgress', 100],
        [first.jobId, 'JobEnd', undefined],
        [second.jobId, 'JobStart', undefined],
        [second.jobId, 'JobEnd', undefined],
      ]);
      // Each execution received its own transferred port.
      expect(seen).toEqual([
        {
          kind: 'job',
          jobId: first.jobId,
          jobName: 'report',
          attempt: 1,
          payload: { action: 'progress', ms: 300 },
          token: 1,
        },
        {
          kind: 'job',
          jobId: second.jobId,
          jobName: 'report',
          attempt: 1,
          payload: { ms: 1 },
          token: 2,
        },
      ]);
    } finally {
      clearInterval(interval);
    }
  });

  it('retries a failed attempt in a new worker with new resources', async () => {
    const { createWorker, getJobExecutor } = service(2);
    const { seen, workerOptions } = reporting();
    const RetryJob = createWorker<Payload>(entry, {
      type: 'job',
      name: 'retry',
      workerOptions,
    });
    const executor = getJobExecutor('scope');
    const events: JobEvent[] = [];
    executor.subscribe((event) => {
      events.push(event);
    });
    executor.registerJob(RetryJob);
    await executor.setup();
    await executor.addJob(new RetryJob({ failUntil: 1 }));
    await settled(events, 2);
    const failure = events.find((event) => event.name === 'JobError');
    expect(failure).toMatchObject({ reason: 'execute-failed', attempt: 1 });
    expect(failure && 'error' in failure && failure.error).toMatchObject({
      name: 'TypeError',
      message: 'attempt 1 failed',
    });
    expect(events.at(-1)).toMatchObject({ name: 'JobEnd', attempt: 2 });
    expect(seen.map(({ attempt, token }) => [attempt, token])).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it('turns failures, crashes and early exits into ordinary failures', async () => {
    const { createWorker } = service();
    const Adapter = createWorker<Payload>(entry, {
      type: 'job',
      name: 'failing',
    });
    const run = (payload: Payload) => new Adapter(payload).execute(context());
    await expect(run({ action: 'fail' })).rejects.toMatchObject({
      name: 'RangeError',
      message: 'computation failed',
    });
    await expect(run({ action: 'exit' })).rejects.toThrow(
      /exited with code 3 before reporting a result/u,
    );
    // A rejected report rejects in the worker, which fails the execution.
    await expect(
      new Adapter({ action: 'bad-progress' }).execute(
        context({
          reportProgress: () =>
            Promise.reject(new RangeError('Job progress must be a number.')),
        }),
      ),
    ).rejects.toMatchObject({
      name: 'RangeError',
      message: 'Job progress must be a number.',
    });

    const Missing = createWorker(path.join(directory, 'missing.mjs'), {
      type: 'job',
      name: 'missing',
    });
    await expect(new Missing(null).execute(context())).rejects.toThrow(
      /Cannot find module/u,
    );
    const Throwing = createWorker('throw new Error("top level")', {
      type: 'job',
      name: 'throwing',
      workerOptions: { eval: true },
    });
    await expect(new Throwing(null).execute(context())).rejects.toThrow(
      'top level',
    );
    const BadOptions = createWorker(entry, {
      type: 'job',
      name: 'bad-options',
      workerOptions: () => {
        throw new Error('no resources');
      },
    });
    await expect(new BadOptions(null).execute(context())).rejects.toThrow(
      'no resources',
    );

    // A malformed result fails only this execution, not the main thread.
    const Malformed = createWorker(
      `const { parentPort } = require('node:worker_threads');
      parentPort.on('message', () => parentPort.postMessage({ protocol: 'nocobase.worker-task/1', type: 'fail' }));`,
      { type: 'job', name: 'malformed', workerOptions: { eval: true } },
    );
    await expect(new Malformed(null).execute(context())).rejects.toThrow(
      'The worker sent an invalid protocol message.',
    );
  });

  it('answers only progress requests, and none from schedule workers', async () => {
    const { createWorker } = service();
    // The entry fails with the error its request was answered with.
    const asking = (request: string) =>
      `const { parentPort } = require('node:worker_threads');
      const tag = 'nocobase.worker-task/1';
      parentPort.on('message', (message) => {
        if (message.type === 'run') {
          parentPort.postMessage({ protocol: tag, type: 'request', id: 1, request: ${request} });
        } else if (message.type === 'response') {
          parentPort.postMessage({ protocol: tag, type: 'fail', error: message.error });
        }
      });`;
    const reports: number[] = [];
    const Other = createWorker(asking("{ type: 'other' }"), {
      type: 'job',
      name: 'other',
      workerOptions: { eval: true },
    });
    await expect(
      new Other(null).execute(
        context({
          reportProgress: async (progress) => {
            reports.push(progress);
          },
        }),
      ),
    ).rejects.toThrow('A job worker can only request progress.');
    expect(reports).toEqual([]);

    const schedule = createWorker(asking("{ type: 'progress', progress: 1 }"), {
      type: 'schedule',
      name: 'asking',
      options: { every: 1000 },
      payload: null,
      workerOptions: { eval: true },
    });
    await expect(
      schedule.execute({
        jobId: 'asking:1',
        scheduledAt: new Date(),
        runAt: new Date(),
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow('This worker task does not handle requests.');
  });

  it('fails an execution whose task cannot be sent, releasing its thread', async () => {
    const schedule = service().createWorker(entry, {
      type: 'schedule',
      name: 'unclonable',
      options: { every: 1000 },
      payload: { compute: () => 1 },
    });
    await expect(
      schedule.execute({
        jobId: 'unclonable:1',
        scheduledAt: new Date(),
        runAt: new Date(),
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject({
      message: 'The worker could not receive its task.',
      cause: { name: 'DataCloneError' },
    });
    expect(created).toBe(1);
    expect(live.size).toBe(0);
  });

  it('stores reports sent before the result, unless an abort ends the wait', async () => {
    // The entry reports without awaiting it and finishes at once: the thread
    // is gone before the report is stored.
    const Reporting = service().createWorker(
      `const { parentPort } = require('node:worker_threads');
      const tag = 'nocobase.worker-task/1';
      parentPort.once('message', () => {
        parentPort.postMessage({ protocol: tag, type: 'request', id: 1, request: { type: 'progress', progress: 50 } });
        parentPort.postMessage({ protocol: tag, type: 'done', value: undefined });
      });`,
      { type: 'job', name: 'reporting', workerOptions: { eval: true } },
    );
    const run = (signal: AbortSignal) => {
      let store: (() => void) | undefined;
      let done = false;
      const execution = new Reporting(null)
        .execute(
          context({
            signal,
            // A write that returns only when the test lets it.
            reportProgress: () =>
              new Promise<void>((resolve) => {
                store = resolve;
              }),
          }),
        )
        .finally(() => {
          done = true;
        });
      return { execution, stored: () => store, isDone: () => done };
    };

    const stored = run(new AbortController().signal);
    await expect
      .poll(() => stored.stored() !== undefined && live.size === 0)
      .toBe(true);
    expect(stored.isDone()).toBe(false);
    stored.stored()!();
    await expect(stored.execution).resolves.toBeUndefined();

    // A write that never returns cannot hold the execution past an abort.
    const controller = new AbortController();
    const aborted = run(controller.signal);
    await expect
      .poll(() => aborted.stored() !== undefined && live.size === 0)
      .toBe(true);
    expect(aborted.isDone()).toBe(false);
    controller.abort();
    await expect(aborted.execution).resolves.toBeUndefined();
    expect(getEventListeners(controller.signal, 'abort')).toEqual([]);
  });

  it('distinguishes interruption from failure when the signal aborts', async () => {
    const { createWorker } = service();
    const job = (action: string, abortTimeout: number) => {
      const Adapter = createWorker<Payload>(entry, {
        type: 'job',
        name: action,
        abortTimeout,
      });
      const controller = new AbortController();
      const execution = new Adapter({ action }).execute(
        context({ signal: controller.signal }),
      );
      return { controller, execution };
    };

    // A CPU-bound worker cannot read the abort message and is terminated.
    const spinning = job('forever', 50);
    setTimeout(() => spinning.controller.abort(), 100);
    await expect(spinning.execution).rejects.toBeInstanceOf(
      JobInterruptedError,
    );
    expect(getEventListeners(spinning.controller.signal, 'abort')).toEqual([]);

    const cooperating = job('cooperate', 60_000);
    setTimeout(() => cooperating.controller.abort(), 50);
    await expect(cooperating.execution).rejects.toBeInstanceOf(
      JobInterruptedError,
    );

    // Node APIs given the signal throw an AbortError caused by its reason.
    const sleeping = job('timer', 60_000);
    setTimeout(() => sleeping.controller.abort(), 50);
    await expect(sleeping.execution).rejects.toBeInstanceOf(
      JobInterruptedError,
    );
    // So does a worker exiting without a result after the abort.
    const exiting = job('exit-on-abort', 60_000);
    setTimeout(() => exiting.controller.abort(), 50);
    await expect(exiting.execution).rejects.toBeInstanceOf(JobInterruptedError);
    // So does an error named JobInterruptedError thrown after the abort.
    const interrupting = job('interrupt', 60_000);
    setTimeout(() => interrupting.controller.abort(), 50);
    await expect(interrupting.execution).rejects.toBeInstanceOf(
      JobInterruptedError,
    );
    // The AbortError of the work's own timeout stays a failure, even when
    // the execution's signal aborted meanwhile.
    const timingOut = job('timeout', 60_000);
    setTimeout(() => timingOut.controller.abort(), 20);
    await expect(timingOut.execution).rejects.toMatchObject({
      name: 'AbortError',
    });
    await expect(timingOut.execution).rejects.not.toBeInstanceOf(
      JobInterruptedError,
    );

    // Work that finishes after an abort has completed.
    const finishing = job('finish-after-abort', 60_000);
    setTimeout(() => finishing.controller.abort(), 50);
    await expect(finishing.execution).resolves.toBeUndefined();

    // A failure during shutdown stays a failure.
    const Adapter = createWorker<Payload>(entry, {
      type: 'job',
      name: 'fail',
    });
    const controller = new AbortController();
    const failing = new Adapter({ action: 'fail' }).execute(
      context({ signal: controller.signal }),
    );
    controller.abort();
    await expect(failing).rejects.toMatchObject({ name: 'RangeError' });
    // Already aborted before the thread starts: nothing runs.
    const before = created;
    await expect(
      new Adapter({ action: 'fail' }).execute(
        context({ signal: AbortSignal.abort() }),
      ),
    ).rejects.toBeInstanceOf(JobInterruptedError);
    expect(created).toBe(before);
  });

  it.each([
    ['terminated', 'forever'],
    ['exiting by itself', 'exit-on-abort'],
  ])(
    'keeps a task whose worker is %s at shutdown for the next start',
    async (_how, action) => {
      const first = service();
      const { seen, workerOptions } = reporting();
      const Spinning = first.createWorker<Payload>(entry, {
        type: 'job',
        name: 'report',
        // Long enough for an entry that exits by itself to do so first.
        abortTimeout: action === 'forever' ? 20 : 60_000,
        workerOptions,
      });
      const executor = first.getJobExecutor('scope');
      const events: JobEvent[] = [];
      executor.subscribe((event) => {
        events.push(event);
      });
      executor.registerJob(Spinning);
      await executor.setup();
      const { jobId } = await executor.addJob(new Spinning({ action }));
      // The handler is running.
      await expect.poll(() => seen.length).toBe(1);
      await first.shutdown();
      expect(events.at(-1)).toMatchObject({
        name: 'JobError',
        reason: 'interrupted',
      });

      // The next start runs the stored task with the handler registered then.
      const second = service();
      const Finishing = second.createWorker<Payload>(
        `require('node:worker_threads').parentPort.on('message', (message) => {
        if (message.type === 'run' && message.task.payload.action === ${JSON.stringify(action)}) {
          require('node:worker_threads').parentPort.postMessage({ protocol: 'nocobase.worker-task/1', type: 'done', value: undefined });
        }
      });`,
        { type: 'job', name: 'report', workerOptions: { eval: true } },
      );
      const next = second.getJobExecutor('scope');
      const rerun: JobEvent[] = [];
      next.subscribe((event) => {
        rerun.push(event);
      });
      next.registerJob(Finishing);
      await next.setup();
      await settled(rerun, 1);
      expect(rerun.at(-1)).toMatchObject({ name: 'JobEnd', jobId, attempt: 2 });
    },
  );

  it('runs schedule firings in new workers and keeps their failure semantics', async () => {
    const { createWorker, getScheduleExecutor } = service(2);
    const { seen, workerOptions } = reporting();
    const executor = getScheduleExecutor('scope');
    const events: ScheduleEvent[] = [];
    executor.subscribe(async (event) => {
      events.push(event);
    });
    let ticks = 0;
    const interval = setInterval(() => (ticks += 1), 10);
    try {
      await executor.addJob(
        createWorker<Payload>(entry, {
          type: 'schedule',
          name: 'spin',
          options: { every: 200, limit: 3 },
          payload: { ms: 150 },
          workerOptions,
        }),
      );
      await executor.addJob(
        createWorker<Payload>(entry, {
          type: 'schedule',
          name: 'fail',
          options: { every: 200, limit: 1 },
          payload: { action: 'fail' },
        }),
      );
      await executor.setup();
      await expect
        .poll(
          () =>
            events.filter(
              ({ name, jobName }) =>
                name === 'ScheduleEnd' && jobName === 'spin',
            ).length,
          { timeout: 10_000 },
        )
        .toBe(3);
      await expect
        .poll(
          () =>
            events.filter(
              ({ name, jobName }) =>
                name === 'ScheduleError' && jobName === 'fail',
            ).length,
        )
        .toBe(2);
      expect(ticks).toBeGreaterThan(20);
    } finally {
      clearInterval(interval);
    }
    expect(events.find(({ name }) => name === 'ScheduleError')).toMatchObject({
      reason: 'execute-failed',
      error: { name: 'RangeError', message: 'computation failed' },
    });
    expect(
      seen.map(({ kind, jobName, token }) => [kind, jobName, token]),
    ).toEqual([
      ['schedule', 'spin', 1],
      ['schedule', 'spin', 2],
      ['schedule', 'spin', 3],
    ]);
    expect(new Set(seen.map(({ jobId }) => jobId)).size).toBe(3);
  });

  it('stops a running schedule worker at shutdown and keeps the rule', async () => {
    const subject = service();
    const executor = subject.getScheduleExecutor('scope');
    const events: ScheduleEvent[] = [];
    executor.subscribe(async (event) => {
      events.push(event);
    });
    await executor.addJob(
      subject.createWorker<Payload>(entry, {
        type: 'schedule',
        name: 'forever',
        options: { every: 60_000, startDate: new Date(Date.now() - 1) },
        payload: { action: 'forever' },
        abortTimeout: 20,
      }),
    );
    await executor.setup();
    await expect.poll(() => live.size).toBe(1);
    await subject.shutdown();
    expect(events.at(-1)).toMatchObject({
      name: 'ScheduleError',
      reason: 'execute-failed',
    });

    const next = service();
    const restarted = next.getScheduleExecutor('scope');
    await restarted.setup({ consume: false });
    await expect(restarted.getJob('forever')).resolves.toMatchObject({
      payload: { action: 'forever' },
    });
  });
});

// Keeps the factory input type in sync with what entries receive.
expectTypeOf<JobWorkerTaskInput<Payload>['payload']>().toEqualTypeOf<Payload>();
