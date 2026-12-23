import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { DatabaseManager, Row } from '@nocobase/db';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import {
  createJobExecutorService,
  type ManagedJobExecutorService,
  type ScheduleEvent,
  type ScheduleExecutor,
  type ScheduleJob,
} from '@nocobase/jobs';

import {
  SchedulerGovernor,
  type SchedulerGovernorOptions,
} from '../../server/governor.js';
import { DEFINITIONS, OCCURRENCES, ScheduleStore } from '../../server/store.js';
import { schedulerMigrations } from './migrations.js';

/**
 * A database of its own on the dialect the environment selects, with the
 * Scheduler's migrations applied. `destroy()` closes and drops it.
 */
export function createSchedulerDatabase(): Promise<TestDatabase> {
  return createTestDatabase({
    template: true,
    migrations: schedulerMigrations,
  });
}

/** A clock a test moves by hand. */
export function manualClock(start = '2026-12-19T00:00:00.000Z') {
  let current = new Date(start).getTime();
  return {
    now: () => new Date(current),
    advance(ms: number) {
      current += ms;
    },
  };
}

/** Lets a test fail the next queries a governor sends, as a database that drops its connections would. */
export function flakyDatabase(database: DatabaseManager) {
  let failures = 0;
  const proxy = new Proxy(database, {
    get(target, property, receiver) {
      if ((property === 'query' || property === 'transaction') && failures > 0)
        return () => {
          failures -= 1;
          throw new Error('connection reset by peer');
        };
      const value: unknown = Reflect.get(target, property, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  return {
    database: proxy,
    failNext(count = 1) {
      failures = count;
    },
  };
}

/**
 * One application instance: a jobs service on the memory adapter with its own Scheduler governor. Several instances
 * share a database to stand for a cluster.
 */
export interface SchedulerInstance {
  readonly directory: string;
  readonly service: ManagedJobExecutorService;
  readonly governor: SchedulerGovernor;
  executor(scope?: string): ScheduleExecutor;
  /** Resolves once the governor has recorded the next event of that name. */
  recorded(name: ScheduleEvent['name']): Promise<ScheduleEvent>;
  dispose(): Promise<void>;
}

export async function createSchedulerInstance(
  database: () => DatabaseManager,
  options: Partial<SchedulerGovernorOptions> = {},
): Promise<SchedulerInstance> {
  const directory = await mkdtemp(
    path.join(os.tmpdir(), 'nocobase-scheduler-'),
  );
  const service = createJobExecutorService(undefined, {
    appName: 'main',
    storagePath: directory,
    logger: options.logger,
  });
  const governor = new SchedulerGovernor({
    database,
    appName: 'main',
    findExecutor: (scope) => service.findScheduleExecutor(scope),
    registeredNames: (scope) =>
      service
        .listRegisteredSchedules()
        .filter((descriptor) => descriptor.scope === scope)
        .map((descriptor) => descriptor.job.name),
    ...options,
  });
  const waiting = new Map<string, ((event: ScheduleEvent) => void)[]>();
  service.attachScheduleGovernor({
    onBeforeWrite: (descriptor) => governor.onBeforeWrite(descriptor),
    onScopeReady: (...args) => governor.onScopeReady(...args),
    onBeforeRun: (input) => governor.onBeforeRun(input),
    async onEvent(event) {
      try {
        await governor.onEvent(event);
      } finally {
        const resolve = waiting.get(event.name)?.shift();
        resolve?.(event);
      }
    },
  });
  return {
    directory,
    service,
    governor,
    executor: (scope = 'reports') => service.getScheduleExecutor(scope),
    recorded: (name) =>
      new Promise((resolve) => {
        const list = waiting.get(name) ?? [];
        list.push(resolve);
        waiting.set(name, list);
      }),
    dispose: async () => {
      governor.stopHeartbeats();
      await service.shutdown();
      await rm(directory, { recursive: true, force: true });
    },
  };
}

/** A visible schedule that never fires on its own during a test, run with `triggerNow()`. */
export function visibleJob(overrides: Partial<ScheduleJob> = {}): ScheduleJob {
  return {
    name: 'nightly',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    meta: {
      visibility: 'business',
      title: 'Nightly report',
      pausable: true,
      manualTrigger: true,
    },
    execute: async () => ({ rows: 3 }),
    ...overrides,
  };
}

export function storeOf(
  database: () => DatabaseManager,
  now?: () => Date,
): ScheduleStore {
  return new ScheduleStore(database, 'main', now);
}

export function definitions(database: DatabaseManager): Promise<Row[]> {
  return database.query().selectFrom(DEFINITIONS).selectAll().execute();
}

export function occurrences(database: DatabaseManager): Promise<Row[]> {
  return database
    .query()
    .selectFrom(OCCURRENCES)
    .selectAll()
    .orderBy('createdAt')
    .execute();
}

/** Lets the governor's queued writes and any timers due now run. */
export const settle = (ms = 0) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
