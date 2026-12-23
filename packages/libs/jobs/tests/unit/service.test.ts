import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import path from 'node:path';

import { describe, expect, it, vi, onTestFinished } from 'vitest';

import {
  Job,
  ScheduleReceiptCode,
  type ScheduleEvent,
  createJobExecutorService,
  type JobsConfig,
  type JobExecutorServiceDependencies,
} from '../../src/index.js';
import { createJobExecutorServiceWith } from '../../src/service.js';
import { testRegistry } from '../helpers/registry.js';
type ScheduleExecutorFactory = (config: ResolvedJobsConfig) => ScheduleExecutor;
import type { ResolvedJobsConfig } from '../../src/config.js';
import type { ScheduleExecutor } from '../../src/schedule/types.js';

function fakeExecutor(): ScheduleExecutor {
  return {
    addJob: vi.fn(),
    triggerNow: vi.fn(),
    removeJob: vi.fn(),
    countJob: vi.fn(),
    listJob: vi.fn(),
    getJob: vi.fn(),
    subscribe: vi.fn(() => () => undefined),
    setup: vi.fn(async () => undefined),
    shutdown: vi.fn(async () => undefined),
  };
}

function harness(
  config: JobsConfig | undefined,
  dependencies: Partial<JobExecutorServiceDependencies> = {},
) {
  const created: ResolvedJobsConfig[] = [];
  const factory: ScheduleExecutorFactory = (resolved) => {
    created.push(resolved);
    return fakeExecutor();
  };
  const onFallback = vi.fn();
  const service = createJobExecutorServiceWith(
    config,
    {
      appName: 'crm',
      storagePath: '/app/storage/jobs',
      onFallback,
      ...dependencies,
    },
    testRegistry(factory),
  );
  return { service, created, onFallback };
}

const test = {
  adapter: 'test',
  connection: { host: '127.0.0.1', port: 6379 },
} as const;

describe('configuration fallback', () => {
  it('uses the named configuration when it exists', () => {
    const { service, created, onFallback } = harness({
      default: 'memory',
      backends: { memory: { adapter: 'memory' }, 'test-1': test },
    });

    service.getScheduleExecutor('scope-a', 'test-1');

    expect(created).toEqual([
      expect.objectContaining({
        key: 'test-1',
        adapter: 'test',
        builtIn: false,
        scope: 'scope-a',
        namespace: 'crm',
        concurrency: 1,
        attempts: 1,
        connection: { host: '127.0.0.1', port: 6379 },
      }),
    ]);
    expect(onFallback).not.toHaveBeenCalled();
  });

  it('falls back to jobs.default when no name is given or the name is unknown', () => {
    const { service, created, onFallback } = harness({
      default: 'test-1',
      backends: { 'test-1': { ...test, namespace: '{crm}' } },
    });

    const unnamed = service.getScheduleExecutor('scope-a');
    const unknown = service.getScheduleExecutor('scope-a', 'missing');

    expect(unknown).toBe(unnamed);
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ key: 'test-1', namespace: '{crm}' });
    expect(onFallback).not.toHaveBeenCalled();
  });

  it.each([
    ['no jobs configuration', undefined],
    [
      'a configuration without default',
      { backends: { memory: { adapter: 'memory' } } },
    ],
  ] as const)(
    'falls back to the built-in memory configuration with %s',
    (_label, config) => {
      const { service, created, onFallback } = harness(
        config as JobsConfig | undefined,
      );

      service.getScheduleExecutor('scope-a');

      expect(created).toEqual([
        expect.objectContaining({
          adapter: 'memory',
          builtIn: true,
          namespace: 'crm',
          persistencePath: '/app/storage/jobs',
          concurrency: 1,
          attempts: 1,
        }),
      ]);
      expect(onFallback).toHaveBeenCalledTimes(1);
      expect(onFallback).toHaveBeenCalledWith({ scope: 'scope-a' });
    },
  );

  it('rejects a default that names no configuration', () => {
    const { service } = harness({
      default: 'test-2',
      backends: { 'test-1': test },
    });

    expect(() => service.getScheduleExecutor('scope-a')).toThrow(
      /jobs.default.*jobs.backends/u,
    );
  });

  it('fills a memory configuration without a persistence path from storage', () => {
    const { service, created } = harness({
      default: 'memory',
      backends: {
        memory: { adapter: 'memory', concurrency: 2 },
        disk: { adapter: 'memory', persistence: { path: './state' } },
      },
    });

    service.getScheduleExecutor('scope-a');
    service.getScheduleExecutor('scope-a', 'disk');

    expect(created[0]).toMatchObject({
      persistencePath: '/app/storage/jobs',
      concurrency: 2,
    });
    expect(created[1]).toMatchObject({
      persistencePath: path.resolve('./state'),
    });
  });

  it('rejects an unknown adapter', () => {
    const { service } = harness({
      default: 'x',
      backends: { x: { adapter: 'kafka' } as never },
    });

    expect(() => service.getScheduleExecutor('scope-a')).toThrow(
      /backend "kafka"/u,
    );
  });
});

describe('executor identity', () => {
  it('returns one executor per scope and configuration', () => {
    const { service, created } = harness({
      default: 'r',
      backends: { r: test, m: { adapter: 'memory' } },
    });

    const first = service.getScheduleExecutor('scope-a');
    expect(service.getScheduleExecutor('scope-a')).toBe(first);
    expect(service.getScheduleExecutor('scope-a', 'r')).toBe(first);
    expect(service.getScheduleExecutor('scope-b')).not.toBe(first);
    expect(service.getScheduleExecutor('scope-a', 'm')).not.toBe(first);
    expect(created).toHaveLength(3);
  });

  it('takes concurrency and attempts from the selected configuration', () => {
    const { service, created } = harness({
      default: 'r',
      backends: { r: { ...test, concurrency: 5, attempts: 3 } },
    });

    service.getScheduleExecutor('scope-a');

    expect(created[0]).toMatchObject({ concurrency: 5, attempts: 3 });
  });

  it.each([[{ concurrency: 0 }], [{ concurrency: 1.5 }], [{ attempts: -1 }]])(
    'rejects a configuration with %o',
    (settings) => {
      const { service } = harness({
        default: 'r',
        backends: { r: { ...test, ...settings } },
      });

      expect(() => service.getScheduleExecutor('scope-a')).toThrow(
        /positive integer/u,
      );
    },
  );
});

describe('scope validation', () => {
  it.each([
    '@nocobase/app-plugin-scheduler',
    'app-plugin-scheduler',
    'crm_reports.v2',
  ])('accepts %s', (scope) => {
    const { service } = harness(undefined);

    expect(() => service.getScheduleExecutor(scope)).not.toThrow();
  });

  it.each([
    '',
    'a:b',
    'a b',
    'a\tb',
    'a\\b',
    'a/b',
    '@scope/a/b',
    '@scope/../b',
    '../escape',
    '..',
    '@/name',
  ])('rejects %j', (scope) => {
    const { service } = harness(undefined);

    expect(() => service.getScheduleExecutor(scope)).toThrow(
      /Invalid jobs scope/u,
    );
  });
});

describe('createJobExecutorService', () => {
  it('shuts every executor it created down once', async () => {
    const executors: ScheduleExecutor[] = [];
    const factory: ScheduleExecutorFactory = () => {
      const executor = fakeExecutor();
      executors.push(executor);
      return executor;
    };
    const service = createJobExecutorServiceWith(
      undefined,
      { appName: 'crm', storagePath: '/tmp/s' },
      testRegistry(factory),
    );
    service.getScheduleExecutor('a');
    service.getScheduleExecutor('b');

    await service.shutdown();
    await service.shutdown();

    for (const executor of executors) {
      expect(executor.shutdown).toHaveBeenCalledTimes(1);
    }
    expect(() => service.getScheduleExecutor('c')).toThrow(/shut down/u);
  });

  it('is exported as the package entry point', () => {
    expect(createJobExecutorService).toBeTypeOf('function');
  });
});

describe('managed execution', () => {
  const rule = {
    name: 'report',
    options: { cron: '0 0 1 1 *', limit: 4 },
    payload: 'original',
    async execute() {
      return { value: this.payload };
    },
  };
  function fixture(concurrency = 2, attempts = 3) {
    const logger = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    const { service, cleanup } = createTestJobExecutorService({
      concurrency,
      attempts,
      logger,
    });
    onTestFinished(cleanup);
    const executor = service.getScheduleExecutor('reports');
    const events: ScheduleEvent[] = [];
    executor.subscribe(async (event) => {
      events.push(event);
    });
    return { service, executor, events, logger };
  }

  it('runs manual work once without changing the cron rule or consuming its limit', async () => {
    const { service, executor, events, logger } = fixture();
    const failure = new Error('failed');
    await executor.addJob({
      ...rule,
      async execute(context) {
        expect(context.trigger).toBe('manual');
        if (this.payload === 'bad') throw failure;
        return { value: this.payload };
      },
    });
    await executor.setup();
    expect(service.findScheduleExecutor('reports')).toBe(executor);
    expect(service.listRegisteredSchedules()).toMatchObject([
      {
        scope: 'reports',
        backendName: 'memory',
        job: {
          meta: {
            visibility: 'internal',
            manualTrigger: false,
            pausable: false,
            overlap: 'skip',
          },
        },
      },
    ]);
    const before = await executor.getJob(rule.name);
    await expect(
      executor.triggerNow(rule.name, { jobId: 'one', payload: 'bad' }),
    ).resolves.toEqual({
      jobName: rule.name,
      jobId: 'one',
      enqueuedAt: expect.any(Date),
    });
    await executor.triggerNow(rule.name, { payload: 'new' });
    expect(await executor.getJob(rule.name)).toEqual(before);
    await executor.shutdown();
    expect(events.map((e) => e.name)).toEqual([
      'ScheduleStart',
      'ScheduleError',
      'ScheduleStart',
      'ScheduleEnd',
    ]);
    expect(events.at(-1)).toMatchObject({
      trigger: 'manual',
      scope: 'reports',
      backendName: 'memory',
      result: { value: 'new' },
      durationMs: expect.any(Number),
    });
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      {
        scope: 'reports',
        jobName: 'report',
        jobId: 'one',
        attempt: 1,
        durationMs: expect.any(Number),
        reason: 'execute-failed',
        err: failure,
      },
      'ScheduleError',
    );
    expect(logger.debug.mock.calls.map((call) => call[1])).toEqual([
      'ScheduleStart',
      'ScheduleStart',
      'ScheduleEnd',
    ]);
  });

  it('skips a second firing when the first occupies the only slot', async () => {
    const { executor, events, logger } = fixture(1);
    const gate = Promise.withResolvers<void>();
    await executor.addJob({ ...rule, execute: () => gate.promise });
    await executor.setup();
    await executor.triggerNow(rule.name);
    await executor.triggerNow(rule.name);
    gate.resolve();
    await executor.shutdown();
    expect(events.map((event) => event.name)).toEqual([
      'ScheduleStart',
      'ScheduleSkipped',
      'ScheduleEnd',
    ]);
    expect(logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'reports' }),
      'ScheduleSkipped',
    );
  });

  it.each(['skip', 'allow'] as const)(
    'applies local overlap %s to concurrent attempts',
    async (policy) => {
      const { executor, events } = fixture();
      const gate = Promise.withResolvers<void>();
      const execute = vi.fn(() => gate.promise);
      await executor.addJob({
        ...rule,
        ...(policy === 'allow' ? { meta: { overlap: policy } } : {}),
        execute,
      });
      await executor.setup();
      await executor.triggerNow(rule.name);
      await executor.triggerNow(rule.name);
      gate.resolve();
      await executor.shutdown();
      expect(execute).toHaveBeenCalledTimes(policy === 'skip' ? 1 : 2);
      expect(events[1]).toMatchObject(
        policy === 'skip'
          ? { name: 'ScheduleSkipped', reason: 'overlap' }
          : { name: 'ScheduleStart' },
      );
    },
  );

  it('synchronizes visible jobs, removes disabled rules, retains handlers and drains ordered governor events', async () => {
    const { service, executor } = fixture();
    const seen: string[] = [];
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const onScopeReady = vi.fn();
    const onBeforeRun = vi
      .fn()
      .mockResolvedValueOnce('skip')
      .mockResolvedValue('run');
    const onBeforeWrite = vi
      .fn()
      .mockResolvedValueOnce({ enabled: true, remainingLimit: 2 })
      .mockResolvedValue({ enabled: false });
    service.attachScheduleGovernor({
      onBeforeWrite,
      onScopeReady,
      onBeforeRun,
      async onEvent(event) {
        if (event.name === 'ScheduleStart') await gate.promise;
        seen.push(event.name);
      },
    });
    const visible = {
      ...rule,
      meta: {
        visibility: 'system' as const,
        title: { key: 'title', ns: 'reports' },
      },
      async execute() {
        started.resolve();
        await gate.promise;
      },
    };
    await executor.addJob(visible);
    await executor.addJob({ ...rule, name: 'internal' });
    await executor.setup();
    expect(onScopeReady).toHaveBeenCalledWith(
      'reports',
      ['report'],
      expect.any(Object),
    );
    expect(onBeforeWrite).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        scope: 'reports',
        backendName: 'memory',
        job: expect.objectContaining({
          meta: expect.objectContaining({
            manualTrigger: false,
            pausable: false,
          }),
        }),
      }),
    );
    expect((await executor.getJob(rule.name))?.options.limit).toBe(2);
    expect((await executor.addJob(visible)).code).toBe(
      ScheduleReceiptCode.HandlerRegistered,
    );
    expect(await executor.getJob(rule.name)).toBeUndefined();
    await executor.triggerNow(rule.name, { jobId: 'skip' });
    await executor.triggerNow(rule.name);
    await started.promise;
    const closing = executor.shutdown();
    gate.resolve();
    await closing;
    expect(onBeforeRun).toHaveBeenCalledWith({
      scope: 'reports',
      jobId: 'skip',
      jobName: 'report',
      trigger: 'manual',
      overlap: 'skip',
    });
    expect(seen).toEqual(['ScheduleSkipped', 'ScheduleStart', 'ScheduleEnd']);
  });

  it('counts queued, running and permanently failed jobs and logs failure once', async () => {
    const { service, logger } = fixture(1, 1);
    const executor = service.getJobExecutor('batch');
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    class Task extends Job<number> {
      static readonly jobName = 'batch';
      async execute() {
        if (this.payload === 2) {
          second.resolve();
          return;
        }
        started.resolve();
        await gate.promise;
        throw new Error('failed');
      }
    }
    await executor.setup();
    const receipt = await executor.addJob(new Task(1));
    await executor.addJob(new Task(2));
    await started.promise;
    const counts = await service.describeQueues();
    gate.resolve();
    await second.promise;
    expect(counts).toEqual([
      {
        scope: 'batch',
        backend: 'memory',
        counts: { waiting: 1, active: 1, failed: 0 },
      },
    ]);
    expect(await service.describeQueues()).toMatchObject([
      { counts: { waiting: 0, failed: 1 } },
    ]);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      {
        scope: 'batch',
        jobName: 'batch',
        jobId: receipt.jobId,
        attempt: 1,
        reason: 'execute-failed',
        err: expect.any(Error),
        durationMs: expect.any(Number),
      },
      'JobError',
    );
    expect(logger.debug).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'batch' }),
      'JobStart',
    );
  });
});
