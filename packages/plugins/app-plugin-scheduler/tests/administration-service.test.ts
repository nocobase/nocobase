import type { TestDatabase } from '@nocobase/app-testing/server';
import { AppConfig } from '@nocobase/app-server/config';
import type {
  ManagedJobExecutorService,
  ScheduleExecutor,
} from '@nocobase/jobs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { defineSchedulerConfig } from '../server/config.js';
import { LEASE_TTL_MS } from '../server/governor.js';
import { SchedulerAdministration } from '../server/service.js';
import {
  ScheduleStore,
  definitionIdOf,
  occurrenceIdOf,
} from '../server/store.js';
import {
  createSchedulerDatabase,
  createSchedulerInstance,
  definitions,
  manualClock,
  occurrences,
  storeOf,
  visibleJob,
  type SchedulerInstance,
} from './support/scheduler.js';

let db: TestDatabase;
let node: SchedulerInstance;
const extra: SchedulerInstance[] = [];
const scheduleId = definitionIdOf('main', 'reports', 'nightly');
const translate = (label: { key: string }, fallback: string) =>
  label.key === 'jobs.prune' ? 'Clean up history' : fallback;

async function configuration() {
  const config = new AppConfig();
  config.defineSections(
    new Map([['scheduler', defineSchedulerConfig().rules!]]),
  );
  await config.loadSectionEnvironment({});
  return config;
}

async function administration(
  instance: SchedulerInstance,
  now?: () => Date,
  jobs: ManagedJobExecutorService = instance.service,
  backend: { configuration: string; adapter: string; scope?: string } = {
    configuration: 'default',
    adapter: 'memory',
  },
): Promise<SchedulerAdministration> {
  return new SchedulerAdministration({
    store: storeOf(() => db.database, now),
    governor: instance.governor,
    jobs: () => jobs,
    config: await configuration(),
    ...(backend.scope ? { scope: backend.scope } : {}),
    describeJobs: () => ({
      configuration: backend.configuration,
      selectedBy: 'default',
      adapter: backend.adapter,
      multiInstance: backend.adapter !== 'memory',
      concurrency: 1,
      attempts: 1,
      sources: {
        configuration: 'default',
        adapter: 'default',
        concurrency: 'default',
        attempts: 'default',
      },
    }),
    ...(now ? { now } : {}),
  } as never);
}

beforeEach(async () => {
  db = await createSchedulerDatabase();
  node = await createSchedulerInstance(() => db.database);
});

afterEach(async () => {
  for (const created of extra.splice(0)) await created.dispose();
  await node.dispose();
  await db.destroy();
});

async function register(...jobs: Parameters<typeof visibleJob>[0][]) {
  for (const job of jobs) await node.executor().addJob(visibleJob(job));
  await node.executor().setup();
}

describe('SchedulerAdministration', () => {
  it('lists schedules with counts and translated titles, and narrows them by visibility', async () => {
    await register(
      {},
      {
        name: 'prune',
        meta: {
          visibility: 'system',
          title: { key: 'jobs.prune', ns: 'reports' },
        },
      },
    );
    const admin = await administration(node);
    const all = await admin.list({ page: 1, pageSize: 20 }, translate, true);
    expect(all.data.map((row) => [row.title, row.visibility])).toEqual(
      expect.arrayContaining([
        ['Nightly report', 'business'],
        ['Clean up history', 'system'],
      ]),
    );
    expect(all.meta).toMatchObject({
      total: 2,
      canManage: true,
      counts: { all: 2, business: 1, system: 1, enabled: 2, paused: 0 },
      jobs: {
        adapter: 'memory',
        settings: {
          retentionDays: { value: 90, source: 'default' },
          maxOccurrencesPerSchedule: { value: 1000, source: 'default' },
        },
      },
    });
    const system = await admin.list(
      { page: 1, pageSize: 20, visibility: 'system' },
      translate,
      false,
    );
    expect(system.data.map((row) => row.jobName)).toEqual(['prune']);
    expect(system.meta.total).toBe(1);
  });

  it('pauses and resumes a pausable schedule, and refuses one whose code does not allow it', async () => {
    await register({}, { name: 'locked', meta: { visibility: 'business' } });
    const admin = await administration(node);
    const paused = await admin.setEnabled(scheduleId, false, translate);
    expect(paused).toMatchObject({ enabled: false, scheduleStatus: 'paused' });
    expect(paused.nextRunAt).toBeUndefined();
    expect(await node.executor().getJob('nightly')).toBeUndefined();
    const resumed = await admin.setEnabled(scheduleId, true, translate);
    expect(resumed).toMatchObject({ enabled: true, scheduleStatus: 'active' });
    expect(resumed.nextRunAt).toEqual(expect.any(String));
    expect(await node.executor().getJob('nightly')).toBeDefined();
    await expect(
      admin.setEnabled(
        definitionIdOf('main', 'reports', 'locked'),
        false,
        translate,
      ),
    ).rejects.toMatchObject({
      status: 'PERMISSION_DENIED',
      reason: 'SCHEDULE_OPERATION_DISABLED',
    });
  });

  it('runs a schedule by hand, recording who asked, and refuses one without manualTrigger', async () => {
    await register({}, { name: 'locked', meta: { visibility: 'business' } });
    const admin = await administration(node);
    const ended = node.recorded('ScheduleEnd');
    const receipt = await admin.run(scheduleId, 'user-7');
    await ended;
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({
      id: receipt.occurrenceId,
      status: 'succeeded',
      triggerType: 'manual',
      triggeredByUserId: 'user-7',
      executionCount: 1,
    });
    await expect(
      admin.run(definitionIdOf('main', 'reports', 'locked'), 'user-7'),
    ).rejects.toMatchObject({ reason: 'SCHEDULE_OPERATION_DISABLED' });
  });

  it('answers 409 to a manual run while a run holds the schedule', async () => {
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    await register({
      execute: async () => {
        started.resolve();
        await gate.promise;
      },
    });
    const admin = await administration(node);
    const start = node.recorded('ScheduleStart');
    const ended = node.recorded('ScheduleEnd');
    await admin.run(scheduleId, 'user-1');
    await started.promise;
    await start;
    await expect(admin.run(scheduleId, 'user-1')).rejects.toMatchObject({
      status: 'ABORTED',
      reason: 'SCHEDULE_ALREADY_RUNNING',
    });
    const [view] = (
      await admin.list({ page: 1, pageSize: 20 }, translate, true)
    ).data;
    expect(view).toMatchObject({ running: true });
    gate.resolve();
    await ended;
    expect(await occurrences(db.database)).toHaveLength(1);
  });

  it('retries a failed run as a new manual run, and refuses to retry one that succeeded', async () => {
    let fail = true;
    await register({
      execute: async () => {
        if (fail) throw new Error('upstream unavailable');
        return { ok: true };
      },
    });
    const admin = await administration(node);
    const failed = node.recorded('ScheduleError');
    const first = await admin.run(scheduleId, 'user-1');
    await failed;
    fail = false;
    const ended = node.recorded('ScheduleEnd');
    const retried = await admin.retry(first.occurrenceId, 'user-2');
    await ended;
    expect(retried.occurrenceId).not.toBe(first.occurrenceId);
    const rows = new Map(
      (await occurrences(db.database)).map((row) => [row.id, row]),
    );
    expect(rows.get(first.occurrenceId)).toMatchObject({ status: 'failed' });
    expect(rows.get(retried.occurrenceId)).toMatchObject({
      status: 'succeeded',
      triggeredByUserId: 'user-2',
    });
    await expect(
      admin.retry(retried.occurrenceId, 'user-2'),
    ).rejects.toMatchObject({
      status: 'ABORTED',
      reason: 'OCCURRENCE_NOT_RETRYABLE',
    });
    await expect(admin.retry('missing', 'user-2')).rejects.toThrow();
  });

  it('closes a run whose instance was lost before retrying it, and shows it interrupted until then', async () => {
    const clock = manualClock();
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const lostNode = await createSchedulerInstance(() => db.database, {
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    extra.push(lostNode);
    let calls = 0;
    const job = visibleJob({
      execute: async () => {
        calls += 1;
        if (calls === 1) {
          started.resolve();
          await gate.promise;
        }
      },
    });
    await lostNode.executor().addJob(job);
    await lostNode.executor().setup();
    await node.executor().addJob(job);
    await node.executor().setup();
    const start = lostNode.recorded('ScheduleStart');
    const lost = await lostNode.executor().triggerNow('nightly');
    await started.promise;
    await start;
    const lostId = occurrenceIdOf(scheduleId, lost.jobId);

    const admin = await administration(node, () => {
      const now = clock.now();
      return new Date(now.getTime() + LEASE_TTL_MS + 1);
    });
    const page = await admin.occurrences({ scheduleId, limit: 20 });
    // Read-only: the projection says interrupted, the row still says running.
    expect(page.data[0]).toMatchObject({
      id: lostId,
      status: 'interrupted',
      reason: 'lease-expired',
    });
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'running',
    });
    // Every read agrees: the list's last run, both histories' status filters and the attention count.
    const list = await admin.list({ page: 1, pageSize: 20 }, translate, true);
    expect(list.data[0]!.lastRun).toMatchObject({
      id: lostId,
      status: 'interrupted',
    });
    expect(list.meta.counts.attention).toBe(1);
    const detail = await admin.detail(scheduleId, translate);
    expect(detail.lastRun).toMatchObject({ status: 'interrupted' });
    for (const scoped of [{ scheduleId }, {}]) {
      const interrupted = await admin.occurrences(
        { ...scoped, statuses: ['interrupted'], limit: 20 },
        translate,
      );
      expect(interrupted.data.map((run) => run.id)).toEqual([lostId]);
      const running = await admin.occurrences(
        { ...scoped, statuses: ['running'], limit: 20 },
        translate,
      );
      expect(running.data).toEqual([]);
    }

    const ended = node.recorded('ScheduleEnd');
    const retried = await admin.retry(lostId, 'user-3');
    await ended;
    const rows = new Map(
      (await occurrences(db.database)).map((row) => [row.id, row]),
    );
    expect(rows.get(lostId)).toMatchObject({
      status: 'interrupted',
      reason: 'lease-expired',
    });
    expect(rows.get(retried.occurrenceId)).toMatchObject({
      status: 'succeeded',
    });
    gate.resolve();
  });

  it('refuses to retry a run that is still alive, and hides what the backend said when a run cannot be enqueued', async () => {
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    await register({
      execute: async () => {
        started.resolve();
        await gate.promise;
      },
    });
    const admin = await administration(node);
    const start = node.recorded('ScheduleStart');
    const ended = node.recorded('ScheduleEnd');
    const running = await admin.run(scheduleId, 'user-1');
    await started.promise;
    await start;
    await expect(
      admin.retry(running.occurrenceId, 'user-1'),
    ).rejects.toMatchObject({
      status: 'ABORTED',
      reason: 'OCCURRENCE_NOT_RETRYABLE',
      message: expect.stringContaining('still running'),
    });
    gate.resolve();
    await ended;

    const broken = await administration(
      node,
      undefined,
      withExecutor(node, {
        triggerNow: () =>
          Promise.reject(new Error('redis://admin:s3cret@cache:6379 refused')),
      }),
    );
    const refused = await broken.run(scheduleId, 'user-1').catch((e) => e);
    expect(refused).toMatchObject({
      status: 'UNAVAILABLE',
      reason: 'SCHEDULER_UNAVAILABLE',
    });
    expect(String(refused.message)).not.toContain('s3cret');
    // The pending run it recorded is withdrawn.
    expect(await occurrences(db.database)).toHaveLength(1);
  });

  it('keeps the switch where it was when the backend refuses to pause or resume', async () => {
    await register({});
    const refusing = await administration(
      node,
      undefined,
      withExecutor(node, {
        removeJob: () => Promise.reject(new Error('backend down')),
        addJob: () => Promise.reject(new Error('backend down')),
      }),
    );
    await expect(
      refusing.setEnabled(scheduleId, false, translate),
    ).rejects.toMatchObject({ status: 'UNAVAILABLE' });
    expect(Boolean(Number((await definitions(db.database))[0]!.enabled))).toBe(
      true,
    );
    expect(await node.executor().getJob('nightly')).toBeDefined();

    const admin = await administration(node);
    await admin.setEnabled(scheduleId, false, translate);
    await expect(
      refusing.setEnabled(scheduleId, true, translate),
    ).rejects.toMatchObject({ status: 'UNAVAILABLE' });
    expect(Boolean(Number((await definitions(db.database))[0]!.enabled))).toBe(
      false,
    );
    expect(await node.executor().getJob('nightly')).toBeUndefined();
  });

  it('compensates a switch by the step that failed, so the page shows what the backend runs', async () => {
    await register({});
    const admin = await administration(node);
    await admin.setEnabled(scheduleId, false, translate);
    // Switching on: the backend takes the rule, then noting its next firing fails. The schedule stays on.
    const plan = vi
      .spyOn(ScheduleStore.prototype, 'setNextRun')
      .mockRejectedValueOnce(new Error('connection reset'));
    await expect(
      admin.setEnabled(scheduleId, true, translate),
    ).resolves.toMatchObject({ enabled: true, scheduleStatus: 'active' });
    plan.mockRestore();
    expect(Boolean(Number((await definitions(db.database))[0]!.enabled))).toBe(
      true,
    );
    expect(await node.executor().getJob('nightly')).toBeDefined();

    // Switching on again after a pause: the backend fails after storing the rule. The rule is withdrawn.
    await admin.setEnabled(scheduleId, false, translate);
    const executor = node.service.findScheduleExecutor('reports')!;
    const storingThenFailing = await administration(
      node,
      undefined,
      withExecutor(node, {
        addJob: async (job: Parameters<typeof executor.addJob>[0]) => {
          await executor.addJob(job);
          throw new Error('backend timed out');
        },
      }),
    );
    await expect(
      storingThenFailing.setEnabled(scheduleId, true, translate),
    ).rejects.toMatchObject({ status: 'UNAVAILABLE' });
    expect(Boolean(Number((await definitions(db.database))[0]!.enabled))).toBe(
      false,
    );
    expect(await node.executor().getJob('nightly')).toBeUndefined();
  });

  it('never switches a paused schedule on when the backend fails or times out, whichever way it is switched', async () => {
    await register({});
    const executor = node.service.findScheduleExecutor('reports')!;
    const admin = await administration(node);
    const enabled = async () =>
      Boolean(Number((await definitions(db.database))[0]!.enabled));
    const rule = async () =>
      (await node.executor().getJob('nightly')) !== undefined;
    const firesOnSchedule = () =>
      node.governor.onBeforeRun({
        scope: 'reports',
        jobName: 'nightly',
        jobId: `probe-${Math.random()}`,
        overlap: 'skip',
        trigger: 'scheduled',
      });
    // `refused`: the backend fails before changing anything; `timeout`: it applies the change, then fails.
    const failing = (kind: 'refused' | 'timeout', lookup = true) =>
      administration(
        node,
        undefined,
        withExecutor(node, {
          addJob: async (job: Parameters<typeof executor.addJob>[0]) => {
            if (kind === 'timeout') await executor.addJob(job);
            throw new Error(`backend ${kind}`);
          },
          removeJob: async (name: string) => {
            if (kind === 'timeout') await executor.removeJob(name);
            throw new Error(`backend ${kind}`);
          },
          ...(lookup
            ? {}
            : { getJob: () => Promise.reject(new Error('lookup timed out')) }),
        }),
      );
    // previous × requested × failure → whether the request settles, and the switch and the rule it leaves.
    const table = [
      [true, true, 'refused', 'rejects', true, true],
      [true, true, 'timeout', 'rejects', true, true],
      [false, true, 'refused', 'rejects', false, false],
      [false, true, 'timeout', 'rejects', false, false],
      [true, false, 'refused', 'rejects', true, true],
      [true, false, 'timeout', 'resolves', false, false],
      [false, false, 'refused', 'resolves', false, false],
      [false, false, 'timeout', 'resolves', false, false],
    ] as const;
    for (const [previous, requested, kind, settles, on, held] of table) {
      await admin.setEnabled(scheduleId, previous, translate);
      const request = (await failing(kind)).setEnabled(
        scheduleId,
        requested,
        translate,
      );
      if (settles === 'rejects')
        await expect(request).rejects.toMatchObject({ status: 'UNAVAILABLE' });
      else await expect(request).resolves.toMatchObject({ enabled: false });
      expect([
        previous,
        requested,
        kind,
        await enabled(),
        await rule(),
      ]).toEqual([previous, requested, kind, on, held]);
    }

    // The backend cannot say whether it still holds the rule: a schedule that was on ends paused, never on.
    for (const requested of [true, false]) {
      await admin.setEnabled(scheduleId, true, translate);
      await expect(
        (await failing('refused', false)).setEnabled(
          scheduleId,
          requested,
          translate,
        ),
      ).rejects.toMatchObject({ status: 'UNAVAILABLE' });
      expect([requested, await enabled(), await rule()]).toEqual([
        requested,
        false,
        true,
      ]);
      await expect(firesOnSchedule()).resolves.toBe('skip');
    }
    // Pausing it again fails while the rule is still there: it stays paused and its scheduled firings stay refused.
    await expect(
      (await failing('refused')).setEnabled(scheduleId, false, translate),
    ).rejects.toMatchObject({ status: 'UNAVAILABLE' });
    expect([await enabled(), await rule()]).toEqual([false, true]);
    await expect(firesOnSchedule()).resolves.toBe('skip');
  });

  it('redacts history written before redaction existed as it reads it', async () => {
    await register({});
    const admin = await administration(node);
    await db.database
      .query()
      .insertInto('schedule_occurrences')
      .values({
        id: 'legacy-row',
        scheduleId,
        definitionHash: 'hash',
        status: 'failed',
        reason: 'login failed for postgres://app:hunter2@db/app',
        targetType: 'job',
        resultSummary: JSON.stringify({
          rows: 3,
          nested: { apiToken: 'secret-value', list: [{ password: 'p4ss' }] },
        }),
        executionCount: 1,
        scheduledAt: new Date('2026-12-01T00:00:00.000Z'),
        startedAt: new Date('2026-12-01T00:00:00.000Z'),
        lastStartedAt: new Date('2026-12-01T00:00:00.000Z'),
        finishedAt: new Date('2026-12-01T00:00:01.000Z'),
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        updatedAt: new Date('2026-12-01T00:00:01.000Z'),
        triggerType: 'scheduled',
      })
      .execute();
    for (const page of [
      await admin.occurrences({ scheduleId, limit: 20 }),
      await admin.occurrences({ limit: 20 }, translate),
    ]) {
      const text = JSON.stringify(page.data);
      expect(text).toContain('"rows":3');
      for (const secret of ['hunter2', 'secret-value', 'p4ss'])
        expect(text).not.toContain(secret);
    }
  });

  it('says whether the job queues answered, instead of showing an empty list when they did not', async () => {
    await register({});
    const admin = await administration(node);
    await expect(admin.jobsView(true)).resolves.toMatchObject({
      queueStatus: 'reachable',
    });
    const unreachable = await administration(
      node,
      undefined,
      new Proxy(node.service, {
        get: (target, property, receiver) =>
          property === 'describeQueues'
            ? () => Promise.reject(new Error('connect ECONNREFUSED'))
            : Reflect.get(target, property, receiver),
      }),
    );
    await expect(unreachable.jobsView(true)).resolves.toMatchObject({
      queueStatus: 'unreachable',
      queues: [],
    });
  });

  it('calls the backend reachable only when something on it answered, and not verified otherwise', async () => {
    await register({});
    const redis = { configuration: 'shared', adapter: 'redis' };
    const queues = (list: unknown[]) =>
      new Proxy(node.service, {
        get: (target, property, receiver) =>
          property === 'describeQueues'
            ? () => Promise.resolve(list)
            : Reflect.get(target, property, receiver),
      });
    // No queue at all, or only queues on another configuration: nothing answered for the shared backend.
    for (const list of [
      [],
      [{ scope: 'mail', backend: 'memory', counts: { waiting: 0 } }],
    ]) {
      const admin = await administration(node, undefined, queues(list), redis);
      await expect(admin.probeBackend()).resolves.toMatchObject({
        status: 'unverified',
        evidence: 'none',
      });
      await expect(admin.jobsView(true)).resolves.toMatchObject({
        queueStatus: 'reachable',
        backendStatus: 'unverified',
      });
    }
    const counted = await administration(
      node,
      undefined,
      queues([{ scope: 'mail', backend: 'shared', counts: { waiting: 2 } }]),
      redis,
    );
    await expect(counted.probeBackend()).resolves.toMatchObject({
      status: 'reachable',
      evidence: 'job-queue',
    });
    // The Scheduler's own executor asks the backend for its rules.
    const asked = await administration(node, undefined, node.service, {
      ...redis,
      scope: 'reports',
    });
    await expect(asked.probeBackend()).resolves.toMatchObject({
      status: 'reachable',
      evidence: 'schedule-backend',
      configuration: 'shared',
    });
    const failing = await administration(
      node,
      undefined,
      withExecutor(node, {
        countJob: () => Promise.reject(new Error('connect ECONNREFUSED')),
      }),
      { ...redis, scope: 'reports' },
    );
    await expect(failing.jobsView(true)).resolves.toMatchObject({
      backendStatus: 'unreachable',
    });
  });

  it('pages history newest first by a (scheduledAt, id) cursor and filters it', async () => {
    await register({});
    const admin = await administration(node);
    for (let index = 0; index < 5; index += 1) {
      const ended = node.recorded('ScheduleEnd');
      await admin.run(scheduleId, `user-${index}`);
      await ended;
    }
    const first = await admin.occurrences({ limit: 2 }, translate);
    expect(first.data).toHaveLength(2);
    expect(first.data[0]!.scheduleTitle).toBe('Nightly report');
    expect(first.next).toBeDefined();
    const second = await admin.occurrences({ limit: 2, after: first.next! });
    const third = await admin.occurrences({ limit: 2, after: second.next! });
    const ids = [...first.data, ...second.data, ...third.data].map(
      (row) => row.id,
    );
    expect(new Set(ids).size).toBe(5);
    expect(third.next).toBeUndefined();
    const scheduled = ids.map(
      (id) =>
        [...first.data, ...second.data, ...third.data].find(
          (row) => row.id === id,
        )!.scheduledAt,
    );
    expect([...scheduled].sort().reverse()).toEqual(scheduled);
    expect(
      (
        await admin.occurrences({
          limit: 20,
          statuses: ['failed'],
          triggerType: 'manual',
        })
      ).data,
    ).toEqual([]);
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(5);
  });
});

/** The instance's jobs service, with some methods of the `reports` executor replaced. */
function withExecutor(
  instance: SchedulerInstance,
  overrides: Partial<Record<keyof ScheduleExecutor, unknown>>,
): ManagedJobExecutorService {
  const executor = instance.executor();
  const patched = new Proxy(executor, {
    get: (target, property, receiver) =>
      property in overrides
        ? overrides[property as keyof ScheduleExecutor]
        : Reflect.get(target, property, receiver),
  });
  return new Proxy(instance.service, {
    get: (target, property, receiver) =>
      property === 'findScheduleExecutor'
        ? (scope: string) =>
            scope === 'reports' ? patched : target.findScheduleExecutor(scope)
        : Reflect.get(target, property, receiver),
  });
}
