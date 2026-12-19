import type { TestDatabase } from '@nocobase/app-testing/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LEASE_TTL_MS } from '../server/governor.js';
import { definitionIdOf, occurrenceIdOf } from '../server/store.js';
import {
  createSchedulerDatabase,
  createSchedulerInstance,
  definitions,
  flakyDatabase,
  manualClock,
  occurrences,
  settle,
  visibleJob,
  type SchedulerInstance,
} from './support/scheduler.js';

let db: TestDatabase;
const instances: SchedulerInstance[] = [];

async function instance(
  options: Parameters<typeof createSchedulerInstance>[1] = {},
  database = () => db.database,
) {
  const created = await createSchedulerInstance(database, options);
  instances.push(created);
  return created;
}

beforeEach(async () => {
  db = await createSchedulerDatabase();
});

afterEach(async () => {
  for (const created of instances.splice(0)) await created.dispose();
  await db.destroy();
});

const scheduleId = definitionIdOf('main', 'reports', 'nightly');

describe('SchedulerGovernor registration', () => {
  it('records visible schedules with their meta and leaves internal ones out', async () => {
    const { executor } = await instance();
    const reports = executor();
    await reports.addJob(
      visibleJob({
        meta: {
          visibility: 'system',
          title: { key: 'jobs.nightly', ns: 'reports' },
          overlap: 'allow',
        },
      }),
    );
    await reports.addJob(visibleJob({ name: 'poll', meta: undefined }));
    await reports.setup();
    const rows = await definitions(db.database);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: scheduleId,
      scope: 'reports',
      jobName: 'nightly',
      backendName: 'memory',
      visibility: 'system',
      titleI18n: JSON.stringify({ key: 'jobs.nightly', ns: 'reports' }),
      overlap: 'allow',
      lifecycleState: 'active',
    });
    expect(Boolean(Number(rows[0]!.pausable))).toBe(false);
    expect(Boolean(Number(rows[0]!.manualTrigger))).toBe(false);
  });

  it('keeps a paused schedule out of the backend, and switches on one its code no longer lets anyone pause', async () => {
    const first = await instance();
    await first.executor().addJob(visibleJob());
    await first.executor().setup();
    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ enabled: false })
      .where('id', '=', scheduleId)
      .execute();
    await first.dispose();
    instances.splice(instances.indexOf(first), 1);

    const restarted = await instance();
    await restarted.executor().addJob(visibleJob());
    await restarted.executor().setup();
    expect(await restarted.executor().getJob('nightly')).toBeUndefined();
    await restarted.dispose();
    instances.splice(instances.indexOf(restarted), 1);

    const locked = await instance();
    await locked
      .executor()
      .addJob(
        visibleJob({ meta: { visibility: 'business', pausable: false } }),
      );
    await locked.executor().setup();
    expect(await locked.executor().getJob('nightly')).toBeDefined();
    const [row] = await definitions(db.database);
    expect(Boolean(Number(row!.enabled))).toBe(true);
  });

  it('archives the schedules a scope stops registering and removes their rules', async () => {
    const first = await instance();
    await first.executor().addJob(visibleJob());
    await first.executor().addJob(visibleJob({ name: 'weekly' }));
    await first.executor().setup();
    await first.dispose();
    instances.splice(instances.indexOf(first), 1);

    const next = await instance();
    await next.executor().addJob(visibleJob());
    await next.executor().setup();
    await settle(10);
    const rows = await definitions(db.database);
    expect(
      rows.map((row) => [row.jobName, row.lifecycleState, row.inactiveReason]),
    ).toEqual(
      expect.arrayContaining([
        ['nightly', 'active', null],
        ['weekly', 'inactive', 'definition_removed'],
      ]),
    );
    expect(await next.executor().getJob('weekly')).toBeUndefined();
    // A whole plugin gone: nothing registers its scope any more.
    await next.executor('billing').addJob(visibleJob({ name: 'invoice' }));
    await next.executor('billing').setup();
    const orphans = await next.governor.archiveUnregistered(
      next.service
        .listRegisteredSchedules()
        .filter((schedule) => schedule.scope !== 'billing'),
    );
    expect(orphans).toEqual([{ scope: 'billing', jobName: 'invoice' }]);
  });

  it('caps the remaining runs of a limited schedule by the runs already recorded', async () => {
    const { executor, recorded } = await instance();
    const job = visibleJob({ options: { cron: '0 0 1 1 *', limit: 3 } });
    await executor().addJob(job);
    await executor().setup();
    const ended = recorded('ScheduleEnd');
    await executor().triggerNow('nightly');
    await ended;
    const second = await instance();
    await second.executor().addJob(job);
    await second.executor().setup();
    expect((await second.executor().getJob('nightly'))?.options.limit).toBe(2);
  });
});

describe('SchedulerGovernor runs', () => {
  it('records a run from start to end with its duration and a redacted result', async () => {
    const { executor, recorded } = await instance();
    await executor().addJob(
      visibleJob({
        execute: async () => ({ rows: 3, apiToken: 'secret-value' }),
      }),
    );
    await executor().setup();
    const ended = recorded('ScheduleEnd');
    const receipt = await executor().triggerNow('nightly');
    await ended;
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({
      id: occurrenceIdOf(scheduleId, receipt.jobId),
      scheduleId,
      status: 'succeeded',
      triggerType: 'manual',
      executionCount: 1,
    });
    expect(Number(row!.durationMs)).toBeGreaterThanOrEqual(0);
    expect(JSON.parse(String(row!.resultSummary))).toEqual({
      rows: 3,
      apiToken: '[redacted]',
    });
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(1);
    expect(definition!.activeLeaseToken).toBeNull();
  });

  it('records a failure with a one-line reason that hides credentials', async () => {
    const { executor, recorded } = await instance();
    await executor().addJob(
      visibleJob({
        execute: async () => {
          throw new Error(
            'request to https://user:hunter2@api.test failed\nAuthorization: Bearer abc.def',
          );
        },
      }),
    );
    await executor().setup();
    const failed = recorded('ScheduleError');
    await executor()
      .triggerNow('nightly')
      .catch(() => undefined);
    await failed;
    const [row] = await occurrences(db.database);
    expect(row!.status).toBe('failed');
    expect(row!.reason).not.toContain('hunter2');
    expect(row!.reason).not.toContain('abc.def');
    expect(String(row!.reason)).not.toContain('\n');
  });

  it('lets one instance run a schedule that does not allow overlap, and records the other one skipped', async () => {
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const job = visibleJob({
      execute: async () => {
        started.resolve();
        await gate.promise;
        return { done: true };
      },
    });
    const a = await instance();
    const b = await instance();
    for (const node of [a, b]) {
      await node.executor().addJob(job);
      await node.executor().setup();
    }
    const aStarted = a.recorded('ScheduleStart');
    await a.executor().triggerNow('nightly');
    await started.promise;
    await aStarted;
    const skipped = b.recorded('ScheduleSkipped');
    await b.executor().triggerNow('nightly');
    await skipped;
    const ended = a.recorded('ScheduleEnd');
    gate.resolve();
    await ended;
    const rows = await occurrences(db.database);
    expect(rows.map((row) => [row.status, row.reason])).toEqual([
      ['succeeded', null],
      ['skipped', 'overlap'],
    ]);
    const [definition] = await definitions(db.database);
    expect(definition!.activeLeaseToken).toBeNull();
    expect(Number(definition!.runCount)).toBe(1);
  });

  it('takes over a schedule whose instance stopped renewing, and discards the late result of the lost run', async () => {
    const clock = manualClock();
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    let calls = 0;
    const job = visibleJob({
      execute: async () => {
        calls += 1;
        if (calls === 1) {
          started.resolve();
          await gate.promise;
          return { from: 'paused instance' };
        }
        return { from: 'new instance' };
      },
    });
    // The paused instance never beats; the other one reads the shared clock after the lease ran out.
    const paused = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    const healthy = await instance({ now: clock.now });
    for (const node of [paused, healthy]) {
      await node.executor().addJob(job);
      await node.executor().setup();
    }
    const pausedStarted = paused.recorded('ScheduleStart');
    const lost = await paused.executor().triggerNow('nightly');
    await started.promise;
    await pausedStarted;

    clock.advance(LEASE_TTL_MS + 1);
    const takenOver = healthy.recorded('ScheduleEnd');
    const current = await healthy.executor().triggerNow('nightly');
    await takenOver;

    const lostId = occurrenceIdOf(scheduleId, lost.jobId);
    const currentId = occurrenceIdOf(scheduleId, current.jobId);
    const byId = async () =>
      new Map(
        (await occurrences(db.database)).map((row) => [String(row.id), row]),
      );
    expect((await byId()).get(lostId)).toMatchObject({
      status: 'interrupted',
      reason: 'lease-expired',
    });
    expect((await byId()).get(currentId)).toMatchObject({
      status: 'succeeded',
    });

    // The paused instance wakes up and finishes: its outcome must not overwrite what the new run wrote.
    const late = paused.recorded('ScheduleEnd');
    gate.resolve();
    await late;
    const after = await byId();
    expect(after.get(lostId)).toMatchObject({
      status: 'interrupted',
      reason: 'lease-expired',
    });
    expect(after.get(currentId)).toMatchObject({ status: 'succeeded' });
    expect(JSON.parse(String(after.get(currentId)!.resultSummary))).toEqual({
      from: 'new instance',
    });
    const [definition] = await definitions(db.database);
    expect(definition!.activeLeaseToken).toBeNull();
  });

  it('keeps a stale result from a lost run away from the lease a newer run holds', async () => {
    const clock = manualClock();
    const firstGate = Promise.withResolvers<void>();
    const secondGate = Promise.withResolvers<void>();
    const firstStarted = Promise.withResolvers<void>();
    const secondStarted = Promise.withResolvers<void>();
    let calls = 0;
    const job = visibleJob({
      execute: async () => {
        calls += 1;
        if (calls === 1) {
          firstStarted.resolve();
          await firstGate.promise;
        } else {
          secondStarted.resolve();
          await secondGate.promise;
        }
      },
    });
    const paused = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    const healthy = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    for (const node of [paused, healthy]) {
      await node.executor().addJob(job);
      await node.executor().setup();
    }
    const aStart = paused.recorded('ScheduleStart');
    await paused.executor().triggerNow('nightly');
    await firstStarted.promise;
    await aStart;
    clock.advance(LEASE_TTL_MS + 1);
    const bStart = healthy.recorded('ScheduleStart');
    const current = await healthy.executor().triggerNow('nightly');
    await secondStarted.promise;
    await bStart;

    const late = paused.recorded('ScheduleEnd');
    firstGate.resolve();
    await late;
    const [held] = await definitions(db.database);
    // The new run still owns the schedule: the late end released nothing.
    expect(held!.activeOccurrenceId).toBe(
      occurrenceIdOf(scheduleId, current.jobId),
    );
    expect(held!.activeLeaseToken).not.toBeNull();

    const ended = healthy.recorded('ScheduleEnd');
    secondGate.resolve();
    await ended;
    const [released] = await definitions(db.database);
    expect(released!.activeLeaseToken).toBeNull();
  });

  it('renews the lease while a run lasts and keeps beating through a database blip', async () => {
    const flaky = flakyDatabase(db.database);
    const warn = vi.fn();
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const node = await instance(
      {
        heartbeatIntervalMs: 20,
        logger: {
          warn,
          info: vi.fn(),
          error: vi.fn(),
          debug: vi.fn(),
        } as never,
      },
      () => flaky.database,
    );
    await node.executor().addJob(
      visibleJob({
        execute: async () => {
          started.resolve();
          await gate.promise;
        },
      }),
    );
    await node.executor().setup();
    const start = node.recorded('ScheduleStart');
    await node.executor().triggerNow('nightly');
    await started.promise;
    await start;
    const [before] = await definitions(db.database);
    flaky.failNext(1);
    await settle(80);
    const [after] = await definitions(db.database);
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.any(Error) }),
      'Could not renew a schedule lease',
    );
    expect(after!.activeLeaseToken).toBe(before!.activeLeaseToken);
    expect(new Date(after!.leaseExpiresAt as string).getTime()).toBeGreaterThan(
      new Date(before!.leaseExpiresAt as string).getTime(),
    );
    const ended = node.recorded('ScheduleEnd');
    gate.resolve();
    await ended;
  });

  it('records a run whose lease could not be taken during a database blip as failed, without running it', async () => {
    const flaky = flakyDatabase(db.database);
    const node = await instance({}, () => flaky.database);
    const execute = vi.fn(async () => undefined);
    await node.executor().addJob(visibleJob({ execute }));
    await node.executor().setup();
    const failed = node.recorded('ScheduleError');
    flaky.failNext(1);
    await node
      .executor()
      .triggerNow('nightly')
      .catch(() => undefined);
    await failed;
    expect(execute).not.toHaveBeenCalled();
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({
      status: 'failed',
      reason: 'connection reset by peer',
    });
    const [definition] = await definitions(db.database);
    expect(definition!.activeLeaseToken).toBeNull();
    expect(Number(definition!.runCount)).toBe(1);
  });

  it('gives a run of a schedule that allows overlap a lease of its own, not the schedule', async () => {
    const gate = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const node = await instance();
    await node.executor().addJob(
      visibleJob({
        meta: { visibility: 'business', overlap: 'allow' },
        execute: async () => {
          started.resolve();
          await gate.promise;
        },
      }),
    );
    await node.executor().setup();
    const start = node.recorded('ScheduleStart');
    const ended = node.recorded('ScheduleEnd');
    await node.executor().triggerNow('nightly');
    await started.promise;
    await start;
    const [running] = await occurrences(db.database);
    expect(running).toMatchObject({ status: 'running' });
    expect(running!.leaseToken).not.toBeNull();
    expect(running!.leaseExpiresAt).not.toBeNull();
    const [definition] = await definitions(db.database);
    expect(definition!.activeLeaseToken).toBeNull();
    gate.resolve();
    await ended;
    const [finished] = await occurrences(db.database);
    expect(finished).toMatchObject({ status: 'succeeded' });
    expect(finished!.leaseExpiresAt).toBeNull();
  });
});
