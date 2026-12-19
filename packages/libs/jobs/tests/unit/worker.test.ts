import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import { getEventListeners } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  MessageChannel,
  threadId,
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
  createWorkerRpc,
  Job,
  JobInterruptedError,
  WorkerJob,
  type JobClass,
  type JobEvent,
  type JobExecutionContext,
  type ManagedJobExecutorService,
  type ScheduleEvent,
  type ScheduleExecutionContext,
  type ScheduleJob,
  type WorkerContext,
  type WorkerRpc,
  type WorkerScheduleJob,
  type WorkerTaskInput,
} from '../../src/index.js';
import { registerReports } from '../../examples/register.ts';
import type { Payload } from '../fixtures/actions.ts';
import type reportSchedule from '../fixtures/report.schedule.worker.ts';
import type ReportWorker from '../fixtures/report.worker.ts';
import type {
  FieldWorker,
  PlainWorker,
  Recorder,
  Seen,
} from '../fixtures/report.worker.ts';

const fixture = (name: string): URL =>
  new URL(`../fixtures/${name}`, import.meta.url);
const jobModule = fixture('report.worker.ts');
const scheduleModule = fixture('report.schedule.worker.ts');
const nativeEntry = fileURLToPath(fixture('native-entry.mjs'));
// What `@nocobase/worker-thread/worker` resolves to in this workspace.
const workerThreadUrl = new URL(
  '../../../worker-thread/src/worker.ts',
  import.meta.url,
).href;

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

/** Host methods through which module fixtures say what they received. */
function recorder(): { seen: Seen[]; rpc: WorkerRpc<Recorder> } {
  const seen: Seen[] = [];
  return {
    seen,
    rpc: createWorkerRpc({
      record: (value: Seen) => {
        seen.push(value);
      },
    }),
  };
}

interface Reported {
  readonly kind: string;
  readonly jobId: string;
  readonly attempt?: number;
  readonly payload: Payload;
  readonly token: number;
}

/** Gives each native execution a fresh transferred port and collects its report. */
function reporting(): {
  seen: Reported[];
  workerOptions: (task: WorkerTaskInput<Payload>) => {
    workerData: { port: MessagePort; token: number };
    transferList: MessagePort[];
  };
} {
  const seen: Reported[] = [];
  let token = 0;
  return {
    seen,
    workerOptions: () => {
      const { port1, port2 } = new MessageChannel();
      port1.once('message', (message: Reported) => {
        seen.push(message);
        port1.close();
      });
      token += 1;
      return { workerData: { port: port2, token }, transferList: [port2] };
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

function firing(
  overrides: Partial<ScheduleExecutionContext> = {},
): ScheduleExecutionContext {
  return {
    trigger: 'scheduled',
    jobId: 'firing:1',
    scheduledAt: new Date(),
    runAt: new Date(),
    signal: new AbortController().signal,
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

const importWorkerJob = `import { WorkerJob } from ${JSON.stringify(
  new URL('../../src/worker.ts', import.meta.url).href,
)};`;

function moduleUrl(code: string): URL {
  return new URL(`data:text/javascript,${encodeURIComponent(code)}`);
}

describe('createWorker with a module', () => {
  it('reads declarations on the main thread without starting a thread', async () => {
    const { createWorker } = service();
    const { rpc } = recorder();
    const ReportJob = await createWorker<typeof ReportWorker>(jobModule, {
      rpc,
    });
    expectTypeOf(ReportJob).toEqualTypeOf<JobClass<Payload>>();
    expect(ReportJob.jobName).toBe('report');
    expect(Object.hasOwn(ReportJob, 'jobName')).toBe(true);
    expect(() => {
      (ReportJob as { jobName: string }).jobName = 'renamed';
    }).toThrow(TypeError);
    expect(new ReportJob({ ms: 1 })).toBeInstanceOf(Job);
    expect(new ReportJob({ ms: 1 }).payload).toEqual({ ms: 1 });

    // A relative path works like an absolute one.
    const schedule = await createWorker<typeof reportSchedule>(
      path.relative(process.cwd(), fileURLToPath(scheduleModule)),
      { rpc },
    );
    expectTypeOf(schedule).toEqualTypeOf<ScheduleJob<Payload>>();
    expect(schedule).toEqual({
      name: 'daily-report',
      options: { every: 200, limit: 3 },
      payload: { ms: 150, tag: 'declared' },
      execute: expect.any(Function),
    });

    // Without host methods, rpc and the options are optional.
    const Plain = await createWorker<typeof PlainWorker>(jobModule, {
      exportName: 'PlainWorker',
    });
    expect(Plain.jobName).toBe('plain');
    expect(created).toBe(0);
  });

  it('rejects what is not a worker declaration', async () => {
    const { createWorker } = service();
    await expect(
      createWorker(jobModule, { exportName: 'missing' }),
    ).rejects.toThrow(/no export named "missing"/u);
    await expect(
      createWorker(
        moduleUrl(
          `${importWorkerJob} export default class extends WorkerJob { static jobName = "a b"; async execute() {} }`,
        ),
      ),
    ).rejects.toThrow(/jobName/u);
    await expect(
      createWorker(moduleUrl('export default { name: "x", options: {} }')),
    ).rejects.toThrow(/WorkerJob subclass or a WorkerScheduleJob/u);
    // A class with an execute method is not a WorkerJob by its shape alone.
    await expect(
      createWorker(
        moduleUrl(
          'export default class { static jobName = "shaped"; async execute() {} }',
        ),
      ),
    ).rejects.toThrow(/WorkerJob subclass/u);
    await expect(
      createWorker(
        moduleUrl(
          'export default { name: "a:b", options: { every: 1000 }, payload: null, async execute() {} }',
        ),
      ),
    ).rejects.toThrow(/without ":"/u);
    // An ordinary Job runs on the main thread and is registered as it is.
    class Ordinary extends Job {
      static readonly jobName = 'ordinary';
      public async execute(): Promise<void> {}
    }
    const ordinary = path.join(directory, 'ordinary.mjs');
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        ordinary,
        `import { Job } from ${JSON.stringify(new URL('../../src/index.ts', import.meta.url).href)};
        export default class extends Job { static jobName = 'ordinary'; async execute() {} }`,
      ),
    );
    await expect(createWorker(ordinary)).rejects.toThrow(/WorkerJob subclass/u);
    expect(Ordinary.jobName).toBe('ordinary');
    await expect(
      createWorker(jobModule, { mode: 'other' } as never),
    ).rejects.toThrow(/mode/u);
    await expect(createWorker(jobModule, { abortTimeout: -1 })).rejects.toThrow(
      RangeError,
    );
    // An inherited name is not an identity.
    await expect(
      createWorker(
        moduleUrl(
          `${importWorkerJob} export class A extends WorkerJob { static jobName = "a"; async execute() {} } export class B extends A {}`,
        ),
        { exportName: 'B' },
      ),
    ).rejects.toThrow(/jobName/u);
    expect(created).toBe(0);
  });

  it('runs CPU work off the main thread with host methods and ordered progress', async () => {
    const { createWorker, getJobExecutor } = service();
    const { seen, rpc } = recorder();
    const ReportJob = await createWorker<typeof ReportWorker>(jobModule, {
      rpc,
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
      expect(seen).toEqual([
        {
          kind: 'job',
          jobId: first.jobId,
          jobName: 'report',
          attempt: 1,
          payload: { action: 'progress', ms: 300 },
          thread: expect.any(Number),
        },
        {
          kind: 'job',
          jobId: second.jobId,
          jobName: 'report',
          attempt: 1,
          payload: { ms: 1 },
          thread: expect.any(Number),
        },
      ]);
      // Each execution had a thread of its own.
      expect(
        new Set([threadId, ...seen.map(({ thread }) => thread)]).size,
      ).toBe(3);
    } finally {
      clearInterval(interval);
    }
  });

  it('runs a job that takes neither the second parameter nor host methods', async () => {
    const Plain = await service().createWorker<typeof PlainWorker>(jobModule, {
      exportName: 'PlainWorker',
    });
    const reports: number[] = [];
    await expect(
      new Plain({ action: 'progress', ms: 1 }).execute(
        context({
          reportProgress: async (progress) => {
            reports.push(progress);
          },
        }),
      ),
    ).resolves.toBeUndefined();
    expect(reports).toEqual([50, 100]);
  });

  it('runs a job whose execute is a class field', async () => {
    const Field = await service().createWorker<typeof FieldWorker>(jobModule, {
      exportName: 'FieldWorker',
    });
    expectTypeOf(Field).toEqualTypeOf<JobClass<number>>();
    expect(Field.jobName).toBe('field');
    const reports: number[] = [];
    await expect(
      new Field(42).execute(
        context({
          reportProgress: async (progress) => {
            reports.push(progress);
          },
        }),
      ),
    ).resolves.toBeUndefined();
    expect(reports).toEqual([42]);
  });

  it('retries a failed attempt in a new worker', async () => {
    const { createWorker, getJobExecutor } = service(2);
    const { seen, rpc } = recorder();
    const ReportJob = await createWorker<typeof ReportWorker>(jobModule, {
      rpc,
    });
    const executor = getJobExecutor('scope');
    const events: JobEvent[] = [];
    executor.subscribe((event) => {
      events.push(event);
    });
    executor.registerJob(ReportJob);
    await executor.setup();
    await executor.addJob(new ReportJob({ failUntil: 1 }));
    await settled(events, 2);
    const failure = events.find((event) => event.name === 'JobError');
    expect(failure).toMatchObject({ reason: 'execute-failed', attempt: 1 });
    expect(failure && 'error' in failure && failure.error).toMatchObject({
      name: 'TypeError',
      message: 'attempt 1 failed',
    });
    expect(events.at(-1)).toMatchObject({ name: 'JobEnd', attempt: 2 });
    expect(seen.map(({ attempt }) => attempt)).toEqual([1, 2]);
    expect(seen[0]!.thread).not.toBe(seen[1]!.thread);
  });

  it('turns failures and early exits into ordinary failures', async () => {
    const { createWorker } = service();
    const { rpc } = recorder();
    const ReportJob = await createWorker<typeof ReportWorker>(jobModule, {
      rpc,
    });
    const run = (payload: Payload, overrides?: Partial<JobExecutionContext>) =>
      new ReportJob(payload).execute(context(overrides));
    await expect(run({ action: 'fail' })).rejects.toMatchObject({
      name: 'RangeError',
      message: 'computation failed',
      code: 'REPORT_FAILED',
    });
    await expect(run({ action: 'exit' })).rejects.toThrow(
      /exited with code 3 before reporting a result/u,
    );
    // Progress is checked on the main thread and rejects in the worker.
    const reports: number[] = [];
    await expect(
      run(
        { action: 'bad-progress' },
        {
          reportProgress: async (progress) => {
            reports.push(progress);
          },
        },
      ),
    ).rejects.toMatchObject({ name: 'RangeError' });
    expect(reports).toEqual([]);

    // Host methods are the consumer's to supply.
    const WithoutHost = (await createWorker(jobModule)) as JobClass<Payload>;
    await expect(new WithoutHost({}).execute(context())).rejects.toThrow(
      'This worker execution has no host RPC methods.',
    );
  });

  it('runs schedule firings with the firing payload and no shared state', async () => {
    const { createWorker, getScheduleExecutor } = service(2);
    const { seen, rpc } = recorder();
    const schedule = await createWorker<typeof reportSchedule>(scheduleModule, {
      rpc,
    });
    const executor = getScheduleExecutor('scope');
    const events: ScheduleEvent[] = [];
    executor.subscribe(async (event) => {
      events.push(event);
    });
    let ticks = 0;
    const interval = setInterval(() => (ticks += 1), 10);
    try {
      await executor.addJob(schedule);
      // A copy with its own name and payload runs the same declaration.
      await executor.addJob({
        ...schedule,
        name: 'failing-report',
        options: { every: 200, limit: 1 },
        payload: { action: 'fail', tag: 'copy' },
      });
      await executor.setup();
      await expect
        .poll(
          () =>
            events.filter(
              ({ name, jobName }) =>
                name === 'ScheduleEnd' && jobName === 'daily-report',
            ).length,
          { timeout: 10_000 },
        )
        .toBe(3);
      await expect
        .poll(
          () =>
            events.filter(
              ({ name, jobName }) =>
                name === 'ScheduleError' && jobName === 'failing-report',
            ).length,
        )
        .toBe(2);
      expect(ticks).toBeGreaterThan(20);
    } finally {
      clearInterval(interval);
    }
    expect(events.find(({ name }) => name === 'ScheduleError')).toMatchObject({
      reason: 'execute-failed',
      error: { name: 'RangeError', code: 'REPORT_FAILED' },
    });
    const declared = seen.filter(({ name }) => name === 'daily-report');
    expect(declared).toHaveLength(3);
    for (const entry of declared) {
      expect(entry).toMatchObject({
        payload: { ms: 150, tag: 'declared' },
        firings: 1,
      });
    }
    expect(new Set(declared.map(({ jobId }) => jobId)).size).toBe(3);
    expect(new Set(declared.map(({ thread }) => thread)).size).toBe(3);
    expect(seen.filter(({ name }) => name === 'failing-report')).toEqual([
      expect.objectContaining({
        payload: { action: 'fail', tag: 'copy' },
        firings: 1,
      }),
      expect.objectContaining({
        payload: { action: 'fail', tag: 'copy' },
        firings: 1,
      }),
    ]);
  });

  it('stops a running schedule worker at shutdown and keeps the rule', async () => {
    const subject = service();
    const { rpc } = recorder();
    const schedule = await subject.createWorker<typeof reportSchedule>(
      scheduleModule,
      { rpc, abortTimeout: 20 },
    );
    const executor = subject.getScheduleExecutor('scope');
    const events: ScheduleEvent[] = [];
    executor.subscribe(async (event) => {
      events.push(event);
    });
    await executor.addJob({
      ...schedule,
      name: 'forever',
      options: { every: 60_000, startDate: new Date(Date.now() - 1) },
      payload: { action: 'forever' },
    });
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
  it('runs the documented example', async () => {
    const subject = service();
    const saved = new Map<string, number>();
    const reports = await registerReports(subject, {
      rows: { list: async () => [4, 7, 11] },
      results: {
        save: async (projectId, total) => {
          saved.set(projectId, total);
        },
      },
    });
    const events: JobEvent[] = [];
    subject.getJobExecutor('@acme/app-plugin-reports').subscribe((event) => {
      events.push(event);
    });
    await reports.build('p1');
    await settled(events, 1);
    expect(events.map(({ name }) => name)).toEqual([
      'JobStart',
      'JobProgress',
      'JobEnd',
    ]);
    expect(saved).toEqual(new Map([['p1', 22]]));
    await expect(
      subject
        .getScheduleExecutor('@acme/app-plugin-reports')
        .getJob('daily-report'),
    ).resolves.toMatchObject({ payload: { projectId: 'p1' } });
  });
});

describe('createWorker with a native entry', () => {
  it('returns a job class or a schedule job at once, starting no thread', () => {
    const { createWorker } = service();
    const ReportJob = createWorker<Payload>(nativeEntry, {
      mode: 'native',
      type: 'job',
      name: 'report',
    });
    expectTypeOf(ReportJob).toEqualTypeOf<JobClass<Payload>>();
    expect(ReportJob.jobName).toBe('report');
    expect(new ReportJob({ ms: 1 })).toBeInstanceOf(Job);

    const schedule = createWorker(nativeEntry, {
      mode: 'native',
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
      createWorker(nativeEntry, {
        mode: 'native',
        type: 'job',
        name: 'report',
        workerOptions: { workerData: port2, transferList: [port2] },
      }),
    ).toThrow(/transferList/u);
    port2.close();
    expect(() =>
      createWorker(nativeEntry, { mode: 'native', type: 'job', name: 'a b' }),
    ).toThrow(/jobName/u);
    expect(() =>
      createWorker(nativeEntry, {
        mode: 'native',
        type: 'schedule',
        name: 'a:b',
        options: { every: 1000 },
        payload: null,
      }),
    ).toThrow(/without ":"/u);
    expect(() =>
      createWorker(nativeEntry, {
        mode: 'native',
        type: 'other',
        name: 'report',
      } as never),
    ).toThrow(/type/u);
  });

  it('accepts every entry form native Worker accepts', async () => {
    const { createWorker } = service();
    const library = JSON.stringify(workerThreadUrl);
    const script = `import(${library}).then(({ defineWorker }) => defineWorker(() => {}));`;
    const module = `import { defineWorker } from ${library}; defineWorker(() => {});`;
    const entries: [string | URL, object][] = [
      [nativeEntry, {}],
      [path.relative(process.cwd(), nativeEntry).replace(/^(?!\.)/u, './'), {}],
      [pathToFileURL(nativeEntry), {}],
      [script, { eval: true }],
      [moduleUrl(module), {}],
    ];
    for (const [form, workerOptions] of entries) {
      const Adapter = createWorker<Payload>(form, {
        mode: 'native',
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

  it('gives every execution and retry new resources and stores progress', async () => {
    const { createWorker, getJobExecutor } = service(2);
    const { seen, workerOptions } = reporting();
    const RetryJob = createWorker<Payload>(nativeEntry, {
      mode: 'native',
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
    await executor.addJob(
      new RetryJob({ failUntil: 1, action: 'progress', ms: 1 }),
    );
    await settled(events, 2);
    expect(events.map(({ name, attempt }) => [name, attempt])).toEqual([
      ['JobStart', 1],
      ['JobError', 1],
      ['JobStart', 2],
      ['JobProgress', 2],
      ['JobProgress', 2],
      ['JobEnd', 2],
    ]);
    expect(seen.map(({ attempt, token }) => [attempt, token])).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it('fails executions that cannot start, receive their task or report', async () => {
    const { createWorker } = service();
    const Missing = createWorker(path.join(directory, 'missing.mjs'), {
      mode: 'native',
      type: 'job',
      name: 'missing',
    });
    await expect(new Missing(null).execute(context())).rejects.toThrow(
      /Cannot find module/u,
    );
    const Throwing = createWorker('throw new Error("top level")', {
      mode: 'native',
      type: 'job',
      name: 'throwing',
      workerOptions: { eval: true },
    });
    await expect(new Throwing(null).execute(context())).rejects.toThrow(
      'top level',
    );
    const BadOptions = createWorker(nativeEntry, {
      mode: 'native',
      type: 'job',
      name: 'bad-options',
      workerOptions: () => {
        throw new Error('no resources');
      },
    });
    await expect(new BadOptions(null).execute(context())).rejects.toThrow(
      'no resources',
    );

    const unclonable = createWorker(nativeEntry, {
      mode: 'native',
      type: 'schedule',
      name: 'unclonable',
      options: { every: 1000 },
      payload: { compute: () => 1 },
    });
    await expect(unclonable.execute(firing())).rejects.toMatchObject({
      name: 'DataCloneError',
    });

    // Schedule jobs have no progress.
    const reporting = createWorker(nativeEntry, {
      mode: 'native',
      type: 'schedule',
      name: 'reporting',
      options: { every: 1000 },
      payload: { action: 'schedule-progress' },
    });
    await expect(reporting.execute(firing())).rejects.toThrow(
      'A schedule job has no progress to report.',
    );
    expect(live.size).toBe(0);
  });

  it('stores reports sent before the result, unless an abort ends the wait', async () => {
    // The entry reports without awaiting it and finishes at once: the thread
    // is gone before the report is stored.
    const Reporting = service().createWorker(
      `import(${JSON.stringify(workerThreadUrl)}).then(({ defineWorker }) =>
        defineWorker((task, { reportProgress }) => { void reportProgress(50); }));`,
      {
        mode: 'native',
        type: 'job',
        name: 'reporting',
        workerOptions: { eval: true },
      },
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
});

describe.each([
  [
    'module',
    async (subject: ManagedJobExecutorService, abortTimeout: number) =>
      subject.createWorker<typeof PlainWorker>(jobModule, {
        exportName: 'PlainWorker',
        abortTimeout,
      }),
  ],
  [
    'native',
    async (subject: ManagedJobExecutorService, abortTimeout: number) =>
      subject.createWorker<Payload>(nativeEntry, {
        mode: 'native',
        type: 'job',
        name: 'plain',
        abortTimeout,
      }),
  ],
])('a %s job aborted from outside', (_mode, create) => {
  it('is interrupted when it stops for the abort and fails otherwise', async () => {
    const subject = service();
    // Aborts once the work has started and said so with a first report.
    const job = async (action: string, abortTimeout: number) => {
      const Adapter = await create(subject, abortTimeout);
      const controller = new AbortController();
      const execution = new Adapter({ action }).execute(
        context({
          signal: controller.signal,
          reportProgress: async () => {
            setTimeout(() => controller.abort(), 10);
          },
        }),
      );
      return { controller, execution };
    };

    // A CPU-bound worker cannot read the abort and is terminated.
    const spinning = await job('forever', 50);
    await expect(spinning.execution).rejects.toBeInstanceOf(
      JobInterruptedError,
    );
    expect(getEventListeners(spinning.controller.signal, 'abort')).toEqual([]);
    // Stopping with the signal's reason, a Node AbortError caused by it, an
    // exit without a result or a JobInterruptedError all mean interrupted.
    for (const action of ['cooperate', 'timer', 'exit-on-abort', 'interrupt']) {
      const { execution } = await job(action, 60_000);
      await expect(execution).rejects.toBeInstanceOf(JobInterruptedError);
    }
    // The AbortError of the work's own timeout stays a failure.
    const timingOut = await job('timeout', 60_000);
    await expect(timingOut.execution).rejects.toMatchObject({
      name: 'AbortError',
    });
    await expect(timingOut.execution).rejects.not.toBeInstanceOf(
      JobInterruptedError,
    );
    // Work that finishes after an abort has completed.
    const finishing = await job('finish-after-abort', 60_000);
    await expect(finishing.execution).resolves.toBeUndefined();
    // A business failure during shutdown stays a failure.
    const failing = await job('fail', 60_000);
    await expect(failing.execution).rejects.toMatchObject({
      name: 'RangeError',
    });

    // Already aborted before the thread starts: nothing runs.
    const Adapter = await create(subject, 60_000);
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
    'is kept when its worker is %s at shutdown and runs on the next start',
    async (_how, action) => {
      const first = service();
      // Long enough for a worker that exits by itself to do so first.
      const Stopping = await create(first, action === 'forever' ? 20 : 60_000);
      const executor = first.getJobExecutor('scope');
      const events: JobEvent[] = [];
      executor.subscribe((event) => {
        events.push(event);
      });
      executor.registerJob(Stopping);
      await executor.setup();
      const { jobId } = await executor.addJob(new Stopping({ action }));
      // The work has started.
      await expect
        .poll(() => events.some(({ name }) => name === 'JobProgress'))
        .toBe(true);
      await first.shutdown();
      expect(events.at(-1)).toMatchObject({
        name: 'JobError',
        reason: 'interrupted',
      });

      // The next start runs the stored task with the handler registered then.
      const second = service();
      const Finishing = second.createWorker(nativeEntry, {
        mode: 'native',
        type: 'job',
        name: 'plain',
        workerOptions: { workerData: { finish: true } },
      });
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
});

// The declaration types keep the original contexts and add host methods.
expectTypeOf<
  Parameters<WorkerJob<Payload, { load(): number }>['execute']>
>().toEqualTypeOf<[JobExecutionContext, WorkerContext<{ load(): number }>]>();
expectTypeOf<
  Parameters<WorkerScheduleJob<Payload>['execute']>[0]
>().toEqualTypeOf<ScheduleExecutionContext>();
// A declaration that calls host methods cannot be adapted without them.
export const missingRpc = (): unknown =>
  // @ts-expect-error The export needs `rpc`.
  service().createWorker<typeof ReportWorker>(jobModule);

// The rpc must expose every method the export calls, with compatible
// signatures; methods for other workers may come along.
export const hostContracts = (): unknown[] => [
  service().createWorker<typeof ReportWorker>(jobModule, {
    rpc: createWorkerRpc({ record: (_seen: Seen) => {}, other: () => 1 }),
  }),
  service().createWorker<typeof ReportWorker>(jobModule, {
    // @ts-expect-error `record` is missing.
    rpc: createWorkerRpc({ other: () => 1 }),
  }),
  service().createWorker<typeof ReportWorker>(jobModule, {
    // @ts-expect-error `record` takes a different argument.
    rpc: createWorkerRpc({ record: (_value: number) => {} }),
  }),
];

// A host method declared with method syntax still checks its parameters
// strictly: the rpc callback must accept every argument the job may send.
interface SaveHost {
  save(row: { id: number }): string;
}
class SaveJob extends WorkerJob<null, SaveHost> {
  static readonly jobName = 'save';
  override async execute(
    _context: JobExecutionContext,
    { host }: WorkerContext<SaveHost>,
  ): Promise<void> {
    await host.save({ id: 1 });
  }
}
const saveSchedule: WorkerScheduleJob<null, SaveHost> = {
  name: 'save',
  options: { every: 1000 },
  payload: null,
  async execute(_context, { host }) {
    await host.save({ id: 1 });
  },
};
const narrowed = createWorkerRpc({
  save: (row: { id: number; title: string }) => row.title.toUpperCase(),
});
const narrowedMethod = createWorkerRpc({
  save(row: { id: number; title: string }) {
    return row.title.toUpperCase();
  },
});
const compatible = createWorkerRpc({
  save: async (row: { id: number }) => String(row.id),
  other: () => 1,
});
const wider = createWorkerRpc({ save: (_row: object) => '' });
const missingSave = createWorkerRpc({ other: () => 1 });
const wrongResult = createWorkerRpc({ save: (row: { id: number }) => row.id });
const wrongAsyncResult = createWorkerRpc({
  save: async (row: { id: number }) => row.id,
});
export const parameterContracts = (): unknown[] => [
  // @ts-expect-error `save` needs a `title` the job does not send.
  service().createWorker<typeof SaveJob>(jobModule, { rpc: narrowed }),
  // @ts-expect-error The same with method syntax.
  service().createWorker<typeof SaveJob>(jobModule, { rpc: narrowedMethod }),
  service().createWorker<typeof saveSchedule>(scheduleModule, {
    // @ts-expect-error `save` needs a `title` the schedule does not send.
    rpc: narrowed,
  }),
  service().createWorker<typeof saveSchedule>(scheduleModule, {
    // @ts-expect-error The same with method syntax.
    rpc: narrowedMethod,
  }),
  service().createWorker<typeof SaveJob>(jobModule, { rpc: compatible }),
  service().createWorker<typeof SaveJob>(jobModule, { rpc: wider }),
  service().createWorker<typeof saveSchedule>(scheduleModule, {
    rpc: compatible,
  }),
  service().createWorker<typeof saveSchedule>(scheduleModule, { rpc: wider }),
  // @ts-expect-error `save` is missing.
  service().createWorker<typeof SaveJob>(jobModule, { rpc: missingSave }),
  service().createWorker<typeof saveSchedule>(scheduleModule, {
    // @ts-expect-error `save` is missing.
    rpc: missingSave,
  }),
  // @ts-expect-error `save` returns a number, not a string.
  service().createWorker<typeof SaveJob>(jobModule, { rpc: wrongResult }),
  service().createWorker<typeof saveSchedule>(scheduleModule, {
    // @ts-expect-error The awaited result is a number, not a string.
    rpc: wrongAsyncResult,
  }),
  // Jobs that call no host methods need no rpc.
  service().createWorker<typeof PlainWorker>(jobModule, {
    exportName: 'PlainWorker',
  }),
];
