import path from 'node:path';
import {
  jobExecutorServiceToken,
  managedJobExecutorServiceToken,
} from '@nocobase/app-server/jobs';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import type { ScheduleJob } from '@nocobase/jobs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { demoConfigurationRuntimeToken } from '../../server/configuration/runtime-token.js';
import { DEMO_DATA_RESET_JOB } from '../../server/providers/demo-data.js';
import { demoDataToken } from '../../server/tokens.js';
import {
  createSchedulerServer,
  createStandaloneServer,
} from '../fixtures/app/server/standalone.js';

let app: TestApp;
afterEach(async () => app?.close());

async function setup(env: Record<string, string> = {}) {
  app = await createTestApp({
    createServer: createStandaloneServer,
    server: { env },
    config: { demoMode: { enabled: true } },
  });
  const container = app.application.container;
  const data = container.resolve(demoDataToken);
  data.register({
    id: 'test',
    languages: ['en-US', 'zh-CN'],
    timeZone: (language) =>
      language === 'zh-CN' ? 'Asia/Shanghai' : 'America/New_York',
    accounts: () => [],
    steps: () => [],
    clear: async () => {},
  });
  const rule = () =>
    container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor('@nocobase/app-plugin-demo-mode')
      .getJob(DEMO_DATA_RESET_JOB);
  return {
    config: container.resolve(demoConfigurationRuntimeToken),
    data,
    rule,
  };
}

it('schedules the default reset for a dataset registered after the plugin is ready', async () => {
  const { rule } = await setup();
  await expect
    .poll(async () => (await rule())?.options)
    .toEqual({ cron: '0 3 * * *', tz: 'UTC' });
});

it('keeps the daily reset when Scheduler prunes a removed plugin on the second start', async () => {
  app = await createTestApp({
    createServer: createSchedulerServer,
    config: { demoMode: { enabled: true } },
  });
  const jobs = app.application.container.resolve(jobExecutorServiceToken);
  const removed = jobs.getScheduleExecutor('removed-plugin');
  await removed.addJob({
    name: 'obsolete',
    meta: { visibility: 'system', title: 'Obsolete' },
    options: { cron: '0 0 * * *' },
    payload: {},
    execute: async () => {},
  });
  await removed.setup();
  await app.server.close();

  // A rule added back later would mask a mistaken removal during startup.
  using remove = vi.spyOn(Object.getPrototypeOf(removed), 'removeJob');
  const restarted = await createSchedulerServer({
    viteDevUrl: false,
    configPath: app.config.path,
    env: { APP_STORAGE_DIR: path.join(app.config.directory, 'storage') },
  });
  try {
    expect(remove).toHaveBeenCalledWith('obsolete');
    expect(remove).not.toHaveBeenCalledWith(DEMO_DATA_RESET_JOB);
    const executor = restarted.application.container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor('@nocobase/app-plugin-demo-mode');
    await expect(executor.getJob(DEMO_DATA_RESET_JOB)).resolves.toBeDefined();
  } finally {
    await restarted.close();
  }
});

it('uses the environment schedule independently of the last generated language', async () => {
  const { config, data, rule } = await setup({
    NOCOBASE_DEMO_RESET_HOUR: '4',
    NOCOBASE_DEMO_RESET_MINUTE: '30',
    NOCOBASE_DEMO_RESET_TIMEZONE: 'Asia/Shanghai',
    NOCOBASE_DEMO_RESET_LANGUAGE: 'en-US',
  });
  await data.importNow('1', 'zh-CN');
  await data.whenIdle();
  expect((await rule())?.options).toEqual({
    cron: '30 4 * * *',
    tz: 'Asia/Shanghai',
  });
  expect((await config.read()).schedule).toEqual({
    enabled: true,
    hour: 4,
    minute: 30,
    timezone: 'Asia/Shanghai',
    language: 'en-US',
  });
});

/** The registered daily handler, with background firings stopped so only the simulated minutes run it. */
async function dailyHandler(name = DEMO_DATA_RESET_JOB) {
  const executor = app.application.container
    .resolve(jobExecutorServiceToken)
    .getScheduleExecutor('@nocobase/app-plugin-demo-mode');
  await expect.poll(() => executor.getJob(DEMO_DATA_RESET_JOB)).toBeTruthy();
  const job = (
    executor as unknown as {
      handlers: Map<string, ScheduleJob>;
    }
  ).handlers.get(name)!;
  await executor.shutdown();
  return async (iso: string) => {
    vi.setSystemTime(new Date(iso));
    const runAt = new Date(iso);
    await job.execute({
      jobId: iso,
      scheduledAt: runAt,
      runAt,
      signal: new AbortController().signal,
    });
  };
}

async function interruptSince(iso: string) {
  await app.connection.query
    .updateTable('demoModeDatasets')
    .set({ state: 'importing', updatedAt: new Date(iso) })
    .where('id', '=', 'test')
    .execute();
}

async function dailyRow(day: string) {
  return app.connection.query
    .selectFrom('demoModeDailyResets')
    .select(['state', 'attempt'])
    .where('day', '=', day)
    .executeTakeFirst<{ state: string; attempt: number }>();
}

describe('interrupted operations', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('records only the scheduled reset and leaves idle and simultaneous polls out of history', async () => {
    const { data } = await setup();
    await data.importNow('1');
    await data.whenIdle();
    const jobs = app.application.container.resolve(
      managedJobExecutorServiceToken,
    );
    const executor = jobs.findScheduleExecutor(
      '@nocobase/app-plugin-demo-mode',
    )!;
    const events: string[] = [];
    jobs.attachScheduleGovernor({
      onBeforeWrite: async () => ({ enabled: true }),
      onEvent: async (event) => {
        events.push(event.jobName);
      },
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    const fire = async (name: string, iso: string) => {
      vi.setSystemTime(new Date(iso));
      const done = new Promise<void>((resolve, reject) => {
        const off = executor.subscribe(async (event) => {
          if (event.jobName !== name || event.name === 'ScheduleStart') return;
          off();
          if (event.name === 'ScheduleEnd') resolve();
          else reject(event.error ?? new Error(event.name));
        });
      });
      await executor.triggerNow(name);
      await done;
    };
    await fire('daily-reset-recovery', '2026-10-21T02:59:00Z');
    await fire('daily-reset-recovery', '2026-10-21T03:00:00Z');
    expect(events).toEqual([]);
    expect(await dailyRow('2026-10-21')).toBeUndefined();
    await fire(DEMO_DATA_RESET_JOB, '2026-10-21T03:00:00Z');
    await fire('daily-reset-recovery', '2026-10-21T03:01:00Z');
    expect(events).toEqual([DEMO_DATA_RESET_JOB, DEMO_DATA_RESET_JOB]);
    expect(await dailyRow('2026-10-21')).toMatchObject({
      state: 'succeeded',
      attempt: 1,
    });
  });

  it('pauses for a recent interruption and takes over an abandoned daily reset', async () => {
    const { config, data } = await setup();
    const clear = vi.fn(async () => {});
    data.register({
      id: 'test',
      languages: ['en-US'],
      accounts: () => [],
      steps: () => [],
      clear,
    });
    await data.importNow('1');
    await data.whenIdle();
    const run = await dailyHandler('daily-reset-recovery');
    vi.useFakeTimers({ toFake: ['Date'] });
    // A daily reset claimed its day, then its process stopped mid-operation.
    vi.setSystemTime(new Date('2026-10-21T03:00:00Z'));
    expect(
      await config.claimDaily(new Date('2026-10-21T03:00:00Z')),
    ).toMatchObject({ attempt: 1 });
    await interruptSince('2026-10-21T03:00:00Z');
    await run('2026-10-21T03:30:00Z');
    await run('2026-10-21T03:59:00Z');
    expect(clear).not.toHaveBeenCalled();
    expect((await data.status()).failure?.code).toBe('DEMO_DATA_INTERRUPTED');
    // An hour without renewal: the schedule takes the operation over as the day's next attempt.
    await run('2026-10-21T04:01:00Z');
    expect(clear).toHaveBeenCalledTimes(1);
    expect((await data.status()).state).toBe('ready');
    expect(await dailyRow('2026-10-21')).toMatchObject({
      state: 'succeeded',
      attempt: 2,
    });
  });

  it('takes over a manual operation abandoned an hour before the scheduled minute', async () => {
    const { data } = await setup();
    const clear = vi.fn(async () => {});
    data.register({
      id: 'test',
      languages: ['en-US'],
      accounts: () => [],
      steps: () => [],
      clear,
    });
    await data.importNow('1');
    await data.whenIdle();
    const run = await dailyHandler();
    vi.useFakeTimers({ toFake: ['Date'] });
    await interruptSince('2026-10-22T02:30:00Z');
    await run('2026-10-22T03:00:00Z');
    expect(clear).not.toHaveBeenCalled();
    expect(await dailyRow('2026-10-22')).toBeUndefined();
    await interruptSince('2026-10-23T01:50:00Z');
    await run('2026-10-23T03:00:00Z');
    expect(clear).toHaveBeenCalledTimes(1);
    expect((await data.status()).state).toBe('ready');
    expect(await dailyRow('2026-10-23')).toMatchObject({ state: 'succeeded' });
  });
});
