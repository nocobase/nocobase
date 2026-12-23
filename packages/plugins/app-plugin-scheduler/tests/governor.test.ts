import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { TestDatabase } from '@nocobase/app-testing/server';
import type { ScheduleEvent } from '@nocobase/jobs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LEASE_TTL_MS,
  SCHEDULE_OUTCOME,
  SCHEDULER_SCOPE,
} from '../server/governor.js';
import { LegacySchedulerService } from '../server/legacy-compat.js';
import {
  ScheduleStore,
  definitionIdOf,
  occurrenceIdOf,
} from '../server/store.js';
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

describe('Scheduler upgrades', () => {
  const scope = SCHEDULER_SCOPE;
  const legacy = {
    definitionHash: 'old',
    target: { type: 'api-keys.idle', config: {} },
  };

  it('removes overdue rules before memory consumption and preserves the current schedules and runs', async () => {
    const first = await instance();
    const job = visibleJob({ options: { cron: '0 0 1 1 *', limit: 3 } });
    const paused = visibleJob({ name: 'paused' });
    await first.executor(scope).addJob(job);
    await first.executor(scope).addJob(paused);
    await first.executor(scope).setup();
    const ended = first.recorded('ScheduleEnd');
    await first.executor(scope).triggerNow(job.name);
    await ended;
    const history = await occurrences(db.database);
    const id = definitionIdOf('main', scope, job.name);
    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ scheduledCount: 1 })
      .where('id', '=', id)
      .execute();
    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ enabled: false })
      .where('jobName', '=', paused.name)
      .execute();

    const logger = {
      info: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
    };
    const next = await instance({ logger });
    const expired = {
      options: { every: 60000 },
      nextRunAt: Date.now() - 1000,
      fired: 0,
      settings: { attempts: 1 },
    };
    const moved = 'a'.repeat(64);
    await writeFile(
      path.join(next.directory, 'main.' + encodeURIComponent(scope) + '.json'),
      JSON.stringify({
        version: 1,
        namespace: 'main',
        scope,
        jobs: {
          [id]: { ...expired, payload: null },
          [moved]: { ...expired, payload: legacy },
        },
      }),
    );
    const executor = next.executor(scope);
    await executor.addJob(job);
    await executor.addJob(paused);
    const internal = 'b'.repeat(64);
    await executor.addJob(
      visibleJob({ name: internal, meta: undefined, payload: legacy }),
    );
    await executor.setup();
    await settle();
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalledWith(
      { scope, removed: expect.arrayContaining([id, moved]) },
      'Removed legacy Scheduler rules',
    );
    expect(await executor.getJob(id)).toBeUndefined();
    expect(await executor.getJob(moved)).toBeUndefined();
    expect(await executor.getJob(internal)).toBeDefined();
    expect(await executor.getJob(paused.name)).toBeUndefined();
    expect((await executor.getJob(job.name))?.options.limit).toBe(2);
    expect(await occurrences(db.database)).toEqual(history);
  });

  it('warns without blocking startup when removal fails and retries on the next startup', async () => {
    const logger = {
      info: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      error: vi.fn(),
    };
    const error = new Error('Backend unavailable');
    const jobName = 'a'.repeat(64);
    const context = {
      hasHandler: () => false,
      listRules: async () => [
        { jobName, payload: legacy, options: { every: 60000 } },
      ],
      removeRule: vi
        .fn()
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(true),
    };
    const first = await instance({ logger });
    await first.governor.onScopeReady(scope, [], context);
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      { error, scope },
      expect.stringContaining('legacy Scheduler rules'),
    );
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();

    const next = await instance({ logger });
    await next.governor.onScopeReady(scope, [], context);
    expect(context.removeRule.mock.calls).toEqual([[jobName], [jobName]]);
    expect(logger.info).toHaveBeenCalledWith(
      { scope, removed: [jobName] },
      'Removed legacy Scheduler rules',
    );
  });

  it('scans all pages before deletion and skips unrelated scopes, partial signatures and rolling upgrades', async () => {
    let autoPrune = false;
    const { governor } = await instance({ autoPrune: () => autoPrune });
    const keep = new Map<string, unknown>([
      ['custom', legacy],
      ['A'.repeat(64), legacy],
      ['c'.repeat(64), { target: legacy.target }],
      ['d'.repeat(64), { definitionHash: 'old', target: { type: 1 } }],
    ]);
    const rules = new Map(keep);
    for (let i = 0; i < 205; i++)
      rules.set(String(i).padStart(64, '0'), legacy);
    const context = {
      hasHandler: () => false,
      listRules: vi.fn(async (start: number, end: number) =>
        [...rules].slice(start, end + 1).map(([jobName, payload]) => ({
          jobName,
          payload,
          options: { every: 60000 },
        })),
      ),
      removeRule: vi.fn(async (name: string) => rules.delete(name)),
    };
    await governor.onScopeReady(scope, [], context);
    autoPrune = true;
    await governor.onScopeReady('another-plugin', [], context);
    expect(context.listRules).not.toHaveBeenCalled();
    await governor.onScopeReady(scope, [], context);
    expect(rules).toEqual(keep);
    await governor.onScopeReady(scope, [], context);
    expect(context.removeRule).toHaveBeenCalledTimes(205);
  });
});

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

  it('archives the schedules a scope stops registering and removes their rules, and only hides the ones it keeps internal', async () => {
    const first = await instance();
    await first.executor().addJob(visibleJob());
    await first.executor().addJob(visibleJob({ name: 'weekly' }));
    await first.executor().addJob(visibleJob({ name: 'poll' }));
    await first.executor().setup();
    await first.dispose();
    instances.splice(instances.indexOf(first), 1);

    const next = await instance();
    await next.executor().addJob(visibleJob());
    // Still registered, no longer shown: its rule must keep firing.
    await next.executor().addJob(visibleJob({ name: 'poll', meta: undefined }));
    await next.executor().setup();
    await settle(10);
    const rows = await definitions(db.database);
    expect(
      rows.map((row) => [row.jobName, row.lifecycleState, row.inactiveReason]),
    ).toEqual(
      expect.arrayContaining([
        ['nightly', 'active', null],
        ['weekly', 'inactive', 'definition_removed'],
        ['poll', 'inactive', 'definition_hidden'],
      ]),
    );
    expect(await next.executor().getJob('weekly')).toBeUndefined();
    expect(await next.executor().getJob('poll')).toBeDefined();
    // A whole plugin gone: nothing registers its scope any more.
    await next.executor('billing').addJob(visibleJob({ name: 'invoice' }));
    await next.executor('billing').setup();
    const orphans = await next.governor.archiveUnregistered(
      next.service
        .listRegisteredSchedules()
        .filter((schedule) => schedule.scope !== 'billing'),
    );
    expect(orphans).toEqual([
      { scope: 'billing', jobName: 'invoice', backendName: 'memory' },
    ]);
    // After a full start, a job registered without meta.visibility is hidden, not orphaned.
    await next.executor('billing').addJob(visibleJob({ name: 'sync' }));
    await next.executor('billing').removeJob('sync');
    await expect(
      next.governor.archiveUnregistered(next.service.listRegisteredSchedules()),
    ).resolves.toEqual([]);
  });

  it('caps the remaining runs of a limited schedule by its scheduled firings, not by manual runs', async () => {
    const { executor, recorded } = await instance();
    const job = visibleJob({ options: { cron: '0 0 1 1 *', limit: 3 } });
    await executor().addJob(job);
    await executor().setup();
    const ended = recorded('ScheduleEnd');
    await executor().triggerNow('nightly');
    await ended;
    const [manual] = await definitions(db.database);
    expect([Number(manual!.runCount), Number(manual!.scheduledCount)]).toEqual([
      1, 0,
    ]);
    const second = await instance();
    await second.executor().addJob(job);
    await second.executor().setup();
    expect((await second.executor().getJob('nightly'))?.options.limit).toBe(3);

    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ scheduledCount: 1 })
      .where('id', '=', scheduleId)
      .execute();
    const third = await instance();
    await third.executor().addJob(job);
    await third.executor().setup();
    expect((await third.executor().getJob('nightly'))?.options.limit).toBe(2);
  });

  it('refuses to write or run a visible schedule while its tables cannot be read', async () => {
    const flaky = flakyDatabase(db.database);
    const node = await instance({}, () => flaky.database);
    const execute = vi.fn(async () => undefined);
    await node.executor().addJob(visibleJob({ execute }));
    flaky.failNext(3);
    await expect(node.executor().setup()).rejects.toThrow(
      'The Scheduler cannot read its schedules',
    );
    expect(await definitions(db.database)).toEqual([]);
    // The database is back: the next setup checks and writes it.
    await node.executor().setup();
    expect(await node.executor().getJob('nightly')).toBeDefined();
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

describe('SchedulerGovernor fencing', () => {
  const event = (
    name: ScheduleEvent['name'],
    jobId: string,
    extra: Partial<ScheduleEvent> = {},
  ): ScheduleEvent => ({
    name,
    scope: 'reports',
    backendName: 'memory',
    jobName: 'nightly',
    jobId,
    trigger: 'manual',
    scheduledAt: new Date('2026-12-19T00:00:00.000Z'),
    runAt: new Date('2026-12-19T00:00:00.000Z'),
    ...extra,
  });
  const run = (jobId: string) => ({
    scope: 'reports',
    jobName: 'nightly',
    jobId,
    trigger: 'manual' as const,
    overlap: 'skip' as const,
  });

  // Instance A takes the lease, then stalls before its start is recorded; B takes the schedule over meanwhile.
  async function stalledStart(sameJobId: boolean) {
    const clock = manualClock();
    const a = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    const b = await instance({ now: clock.now });
    for (const node of [a, b]) {
      await node.executor().addJob(visibleJob());
      await node.executor().setup();
    }
    await expect(a.governor.onBeforeRun(run('a'))).resolves.toBe('run');
    clock.advance(LEASE_TTL_MS + 1);
    const bJob = sameJobId ? 'a' : 'b';
    await expect(b.governor.onBeforeRun(run(bJob))).resolves.toBe('run');
    await b.governor.onEvent(event('ScheduleStart', bJob));
    // A resumes: its start and its end come late.
    await a.governor.onEvent(event('ScheduleStart', 'a'));
    await a.governor.onEvent(
      event('ScheduleEnd', 'a', { result: { from: 'stalled' } }),
    );
    await b.governor.onEvent(
      event('ScheduleEnd', bJob, { result: { from: 'current' } }),
    );
    return { bId: occurrenceIdOf(scheduleId, bJob) };
  }

  it('records nothing from a start delivered after another instance took the schedule over', async () => {
    const { bId } = await stalledStart(false);
    const rows = await occurrences(db.database);
    expect(rows.map((row) => [row.id, row.status])).toEqual([
      [bId, 'succeeded'],
    ]);
    expect(JSON.parse(String(rows[0]!.resultSummary))).toEqual({
      from: 'current',
    });
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(1);
    expect(definition!.lastOccurrenceId).toBe(bId);
    expect(definition!.activeLeaseToken).toBeNull();
  });

  it('does not reopen or overwrite a run of the same firing another instance took over', async () => {
    const { bId } = await stalledStart(true);
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({ id: bId, status: 'succeeded' });
    expect(Number(row!.executionCount)).toBe(1);
    expect(JSON.parse(String(row!.resultSummary))).toEqual({
      from: 'current',
    });
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(1);
  });

  it('leaves a run whose lease was renewed after it was read alone, and closes it once it is lost', async () => {
    const clock = manualClock();
    const node = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    await node.executor().addJob(visibleJob());
    await node.executor().setup();
    await node.governor.onBeforeRun(run('a'));
    await node.governor.onEvent(event('ScheduleStart', 'a'));
    const store = new ScheduleStore(() => db.database, 'main', clock.now);
    const id = occurrenceIdOf(scheduleId, 'a');
    clock.advance(LEASE_TTL_MS + 1);
    const stale = (await store.occurrence(id))!;
    // The heartbeat lands between the read and the close.
    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ leaseExpiresAt: new Date(clock.now().getTime() + LEASE_TTL_MS) })
      .where('id', '=', scheduleId)
      .execute();
    await expect(node.governor.closeExpired(stale)).resolves.toEqual({
      status: 'running',
      closed: false,
    });
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'running',
    });
    clock.advance(LEASE_TTL_MS + 1);
    await expect(
      node.governor.closeExpired((await store.occurrence(id))!),
    ).resolves.toEqual({ status: 'interrupted', closed: true });
    const [definition] = await definitions(db.database);
    expect(definition!.activeLeaseToken).toBeNull();
  });
});

describe('SchedulerGovernor attempts', () => {
  const event = (
    name: ScheduleEvent['name'],
    attempt: number,
    extra: Partial<ScheduleEvent> = {},
  ): ScheduleEvent => ({
    name,
    scope: 'reports',
    backendName: 'memory',
    jobName: 'nightly',
    jobId: 'a',
    trigger: 'scheduled',
    attempt,
    scheduledAt: new Date('2026-12-19T00:00:00.000Z'),
    runAt: new Date('2026-12-19T00:00:00.000Z'),
    ...extra,
  });
  const run = (trigger: 'scheduled' | 'manual' = 'scheduled') => ({
    scope: 'reports',
    jobName: 'nightly',
    jobId: 'a',
    trigger,
    overlap: 'allow' as const,
  });
  const allowJob = () =>
    visibleJob({
      meta: { visibility: 'business', overlap: 'allow', pausable: true },
    });

  it('records the success of a retry once the failed attempt before it was fully recorded, on any instance', async () => {
    const a = await instance();
    const b = await instance();
    const late = await instance();
    for (const node of [a, b, late]) {
      await node.executor().addJob(allowJob());
      await node.executor().setup();
    }
    await a.governor.onBeforeRun(run());
    await a.governor.onEvent(event('ScheduleStart', 1));
    await a.governor.onEvent(
      event('ScheduleError', 1, {
        error: new Error('boom'),
        reason: 'execute-failed',
      }),
    );
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'failed',
    });
    // The retry runs on another instance, which never saw the first attempt.
    await b.governor.onBeforeRun(run());
    await b.governor.onEvent(event('ScheduleStart', 2));
    // The first attempt, delivered once more by an instance that comes back late, changes nothing.
    await late.governor.onBeforeRun(run());
    await late.governor.onEvent(event('ScheduleStart', 1));
    await late.governor.onEvent(
      event('ScheduleEnd', 1, { result: { from: 'late' } }),
    );
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'running',
    });
    await b.governor.onEvent(
      event('ScheduleEnd', 2, { result: { from: 'retry' } }),
    );
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({ status: 'succeeded', reason: null });
    expect(Number(row!.attempt)).toBe(2);
    expect(Number(row!.executionCount)).toBe(2);
    expect(JSON.parse(String(row!.resultSummary))).toEqual({ from: 'retry' });
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(1);
    expect(Number(definition!.scheduledCount)).toBe(1);
  });

  it('counts every firing that starts at the same time on several instances', async () => {
    const nodes = [await instance(), await instance(), await instance()];
    for (const node of nodes) {
      await node.executor().addJob(allowJob());
      await node.executor().setup();
    }
    await Promise.all(
      Array.from({ length: 24 }, async (_, index) => {
        const node = nodes[index % nodes.length]!;
        const jobId = `firing-${index}`;
        await node.governor.onBeforeRun({ ...run(), jobId });
        await node.governor.onEvent(event('ScheduleStart', 1, { jobId }));
      }),
    );
    const [definition] = await definitions(db.database);
    expect(Number(definition!.runCount)).toBe(24);
    expect(Number(definition!.scheduledCount)).toBe(24);
    expect(await occurrences(db.database)).toHaveLength(24);
  });

  it('does not fire a paused schedule whose rule is still in the backend, and still runs it by hand', async () => {
    const node = await instance();
    await node.executor().addJob(visibleJob());
    await node.executor().addJob(
      visibleJob({
        name: 'hourly',
        meta: { visibility: 'business', overlap: 'allow', pausable: true },
      }),
    );
    await node.executor().setup();
    await db.database
      .query()
      .updateTable('schedule_definitions')
      .set({ enabled: false })
      .allowAllRows()
      .execute();
    for (const [jobName, overlap] of [
      ['nightly', 'skip'],
      ['hourly', 'allow'],
    ] as const) {
      const input = { scope: 'reports', jobName, jobId: 'x', overlap };
      await expect(
        node.governor.onBeforeRun({ ...input, trigger: 'scheduled' }),
      ).resolves.toBe('skip');
      await node.governor.onEvent({
        ...event('ScheduleSkipped', 1, { jobName, jobId: 'x' }),
        reason: 'overlap',
      });
      await expect(
        node.governor.onBeforeRun({ ...input, jobId: 'y', trigger: 'manual' }),
      ).resolves.toBe('run');
    }
    const rows = await occurrences(db.database);
    expect(rows.map((row) => [row.status, row.reason])).toEqual([
      ['skipped', 'paused'],
      ['skipped', 'paused'],
    ]);
  });
});

describe('SchedulerGovernor start barrier', () => {
  it('keeps the lease locked while a start is written, so a takeover waits and finds it renewed', async () => {
    const clock = manualClock();
    const gate = Promise.withResolvers<void>();
    const paused = Promise.withResolvers<void>();
    let armed = false;
    // Pauses A between the lease check and the occurrence insert of its start.
    const barrier = new Proxy(db.database, {
      get(target, property, receiver) {
        if (property === 'transaction')
          return (callback: (connection: unknown) => Promise<unknown>) =>
            target.transaction(async (connection) => {
              const query = new Proxy(connection.query, {
                get(inner, name, innerReceiver) {
                  const value: unknown = Reflect.get(
                    inner,
                    name,
                    innerReceiver,
                  );
                  if (name === 'selectFrom' && armed)
                    return (table: string) => {
                      const builder = (
                        inner.selectFrom as (t: string) => unknown
                      )(table);
                      if (table !== 'schedule_occurrences') return builder;
                      armed = false;
                      paused.resolve();
                      return new Proxy(builder as object, {
                        get(b, key, r) {
                          const member: unknown = Reflect.get(b, key, r);
                          if (typeof member !== 'function') return member;
                          return (...args: unknown[]) => {
                            const next = (
                              member as (...a: unknown[]) => unknown
                            ).apply(b, args);
                            if (key !== 'executeTakeFirst') return next;
                            return gate.promise.then(() => next);
                          };
                        },
                      });
                    };
                  return typeof value === 'function'
                    ? value.bind(inner)
                    : value;
                },
              });
              return callback({ ...connection, query });
            });
        const value: unknown = Reflect.get(target, property, receiver);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    const a = await instance(
      { now: clock.now, heartbeatIntervalMs: 3_600_000 },
      () => barrier,
    );
    const b = await instance({ now: clock.now });
    for (const node of [a, b]) {
      await node.executor().addJob(visibleJob());
      await node.executor().setup();
    }
    const input = (jobId: string) => ({
      scope: 'reports',
      jobName: 'nightly',
      jobId,
      trigger: 'manual' as const,
      overlap: 'skip' as const,
    });
    await a.governor.onBeforeRun(input('a'));
    clock.advance(LEASE_TTL_MS - 1);
    armed = true;
    const start = a.governor.onEvent({
      name: 'ScheduleStart',
      scope: 'reports',
      backendName: 'memory',
      jobName: 'nightly',
      jobId: 'a',
      trigger: 'manual',
      scheduledAt: clock.now(),
      runAt: clock.now(),
    });
    await paused.promise;
    // A's lease would have run out by now, had its start not renewed it.
    clock.advance(2);
    const takeover = b.governor.onBeforeRun(input('b'));
    await settle(20);
    gate.resolve();
    await start;
    await expect(takeover).resolves.toBe('skip');
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({
      id: occurrenceIdOf(scheduleId, 'a'),
      status: 'running',
    });
  }, 15_000);
});

describe('SchedulerGovernor outcomes of former targets', () => {
  const scope = '@nocobase/app-plugin-scheduler';

  it('keeps an accepted firing waiting until its target reports, and records a skipped one as skipped', async () => {
    const node = await instance();
    const legacy = new LegacySchedulerService({
      addJob: () => undefined,
      drain: async () => undefined,
      complete: (jobNames, jobId, reference, completion) =>
        node.governor.completeWaiting(
          scope,
          jobNames,
          jobId,
          reference,
          completion,
        ),
    });
    let answer: 'accepted' | 'skipped' = 'accepted';
    const handle = legacy.registerTarget({
      type: 'export',
      title: 'Export',
      validate: () => ({ valid: true }),
      start: async () =>
        answer === 'accepted'
          ? { state: 'accepted', reference: { type: 'task', id: '7' } }
          : { state: 'skipped', reason: 'nothing to export' },
    });
    legacy.defineSchedule({
      key: 'exports:nightly',
      title: 'Nightly export',
      schedule: { cron: '0 3 * * *' },
      target: { type: 'export', config: {} },
    });
    const executor = node.executor(scope);
    for (const job of legacy.jobs()) await executor.addJob(job);
    await executor.setup();
    const id = definitionIdOf('main', scope, 'exports%3Anightly');
    const status = async (jobId: string) =>
      (await occurrences(db.database)).find(
        (row) => row.id === occurrenceIdOf(id, jobId),
      );

    const accepted = node.recorded('ScheduleEnd');
    const first = await executor.triggerNow('exports%3Anightly');
    await accepted;
    expect(await status(first.jobId)).toMatchObject({ status: 'waiting' });
    await handle.reportCompletion(
      first.jobId,
      { type: 'task', id: '7' },
      { status: 'failed', reason: 'export failed: password=hunter2' },
    );
    const failed = await status(first.jobId);
    expect(failed).toMatchObject({ status: 'failed' });
    expect(String(failed!.reason)).not.toContain('hunter2');
    // A second report of a closed run changes nothing.
    await handle.reportCompletion(
      first.jobId,
      { type: 'task', id: '7' },
      { status: 'succeeded' },
    );
    expect(await status(first.jobId)).toMatchObject({ status: 'failed' });

    answer = 'skipped';
    const skipped = node.recorded('ScheduleEnd');
    const second = await executor.triggerNow('exports%3Anightly');
    await skipped;
    expect(await status(second.jobId)).toMatchObject({
      status: 'skipped',
      reason: 'nothing to export',
    });
  });
  const waiting = (id: string): ScheduleEvent['result'] =>
    ({
      accepted: { type: 'task', id },
      [SCHEDULE_OUTCOME]: {
        status: 'waiting',
        reference: { type: 'task', id },
      },
    }) as unknown as ScheduleEvent['result'];
  const event = (
    name: ScheduleEvent['name'],
    extra: Partial<ScheduleEvent> = {},
  ): ScheduleEvent => ({
    name,
    scope: 'reports',
    backendName: 'memory',
    jobName: 'nightly',
    jobId: 'a',
    trigger: 'scheduled',
    scheduledAt: new Date('2026-12-19T00:00:00.000Z'),
    runAt: new Date('2026-12-19T00:00:00.000Z'),
    ...extra,
  });
  const run = {
    scope: 'reports',
    jobName: 'nightly',
    jobId: 'a',
    trigger: 'scheduled' as const,
    overlap: 'skip' as const,
  };
  const report = (
    node: SchedulerInstance,
    id: string,
    status: 'succeeded' | 'failed',
  ) =>
    node.governor.completeWaiting(
      'reports',
      ['nightly'],
      'a',
      { type: 'task', id },
      { status, result: { from: id } },
    );

  it('accepts a report only for the reference the current run recorded, after another instance took it over', async () => {
    const clock = manualClock();
    const a = await instance({
      now: clock.now,
      heartbeatIntervalMs: 3_600_000,
    });
    const b = await instance({ now: clock.now });
    for (const node of [a, b]) {
      await node.executor().addJob(visibleJob());
      await node.executor().setup();
    }
    await a.governor.onBeforeRun(run);
    await a.governor.onEvent(event('ScheduleStart'));
    clock.advance(LEASE_TTL_MS + 1);
    // B takes the same firing over; its target accepts the work as task 2 and the run waits for it.
    await expect(b.governor.onBeforeRun(run)).resolves.toBe('run');
    await b.governor.onEvent(event('ScheduleStart'));
    await b.governor.onEvent(event('ScheduleEnd', { result: waiting('2') }));
    // A's target, started as task 1 before the takeover, reports first.
    await a.governor.onEvent(event('ScheduleEnd', { result: waiting('1') }));
    await expect(report(a, '1', 'failed')).resolves.toBe(false);
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'waiting',
      targetReferenceType: 'task',
      targetReferenceId: '2',
    });
    await expect(report(b, '2', 'succeeded')).resolves.toBe(true);
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({ status: 'succeeded' });
    expect(JSON.parse(String(row!.resultSummary))).toEqual({ from: '2' });
  });

  it('keeps a report that arrives before its run is waiting, and applies the one for the reference the run records', async () => {
    const node = await instance();
    await node.executor().addJob(visibleJob());
    await node.executor().setup();
    await node.governor.onBeforeRun(run);
    await node.governor.onEvent(event('ScheduleStart'));
    // Both targets report while the run is still running: an old one and the current one.
    await expect(report(node, '1', 'failed')).resolves.toBe(true);
    await expect(report(node, '2', 'succeeded')).resolves.toBe(true);
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'running',
    });
    await node.governor.onEvent(event('ScheduleEnd', { result: waiting('2') }));
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({ status: 'succeeded', targetReceipt: null });
    expect(JSON.parse(String(row!.resultSummary))).toEqual({ from: '2' });
    await expect(report(node, '1', 'failed')).resolves.toBe(false);
  });

  it('stores a report kept before its run waits redacted and bounded, and clears what no longer applies', async () => {
    const node = await instance();
    await node.executor().addJob(visibleJob());
    await node.executor().setup();
    const receipt = async () =>
      (await occurrences(db.database))[0]!.targetReceipt as string | null;
    const early = (id: string) =>
      node.governor.completeWaiting(
        'reports',
        ['nightly'],
        'a',
        { type: 'task', id },
        {
          status: 'failed',
          reason: 'upload failed: password=hunter2',
          result: { password: 'hunter2', log: 'x'.repeat(17_000) },
        },
      );

    // The run ends with an error: the reports kept while it ran are cleared.
    await node.governor.onBeforeRun(run);
    await node.governor.onEvent(event('ScheduleStart'));
    await expect(early('1')).resolves.toBe(true);
    const stored = (await receipt())!;
    expect(stored).not.toContain('hunter2');
    expect(Buffer.byteLength(stored, 'utf8')).toBeLessThanOrEqual(16_384);
    expect(JSON.parse(stored)).toMatchObject({
      reports: [
        {
          reference: { type: 'task', id: '1' },
          completion: { status: 'failed' },
        },
      ],
    });
    await node.governor.onEvent(
      event('ScheduleError', {
        error: new Error('boom'),
        reason: 'execute-failed',
      }),
    );
    expect((await occurrences(db.database))[0]).toMatchObject({
      status: 'failed',
      targetReceipt: null,
    });

    // The run waits for another reference: the kept report can never apply and is cleared.
    await node.governor.onBeforeRun({ ...run, jobId: 'b' });
    await node.governor.onEvent(event('ScheduleStart', { jobId: 'b' }));
    await expect(
      node.governor.completeWaiting(
        'reports',
        ['nightly'],
        'b',
        { type: 'task', id: '1' },
        { status: 'succeeded', result: { token: 'abc' } },
      ),
    ).resolves.toBe(true);
    await node.governor.onEvent(
      event('ScheduleEnd', { jobId: 'b', result: waiting('2') }),
    );
    const waitingRow = (await occurrences(db.database)).find(
      (row) => row.status === 'waiting',
    );
    expect(waitingRow).toMatchObject({
      targetReferenceId: '2',
      targetReceipt: null,
    });
  });

  it('keeps every reference and status when the kept reports outgrow the limit, so the current one still settles the run', async () => {
    const node = await instance();
    await node.executor().addJob(visibleJob());
    await node.executor().setup();
    const sized = (id: string, status: 'succeeded' | 'failed') =>
      node.governor.completeWaiting(
        'reports',
        ['nightly'],
        'a',
        { type: 'task', id },
        {
          status,
          reason: status === 'failed' ? 'r'.repeat(300) : undefined,
          result: { from: id, log: 'x'.repeat(9_000) },
        },
      );
    await node.governor.onBeforeRun(run);
    await node.governor.onEvent(event('ScheduleStart'));
    // The current target reports success first, then the former one reports failure, each with 9 KB of log.
    await expect(sized('2', 'succeeded')).resolves.toBe(true);
    await expect(sized('1', 'failed')).resolves.toBe(true);
    const stored = String((await occurrences(db.database))[0]!.targetReceipt);
    expect(Buffer.byteLength(stored, 'utf8')).toBeLessThanOrEqual(16_384);
    const { reports } = JSON.parse(stored) as {
      reports: {
        reference: { id: string };
        completion: { status: string; reason: string | null };
      }[];
    };
    expect(
      reports.map(({ reference, completion }) => [
        reference.id,
        completion.status,
      ]),
    ).toEqual([
      ['2', 'succeeded'],
      ['1', 'failed'],
    ]);
    expect(reports[1]!.completion.reason!.length).toBeLessThanOrEqual(120);

    await node.governor.onEvent(event('ScheduleEnd', { result: waiting('2') }));
    const [row] = await occurrences(db.database);
    expect(row).toMatchObject({ status: 'succeeded', targetReceipt: null });
    expect(JSON.parse(String(row!.resultSummary))).toEqual({
      truncated: true,
      limit: 16_384,
    });
  });

  it('records a former target that reports before its start returns', async () => {
    const node = await instance();
    const legacy = new LegacySchedulerService({
      addJob: () => undefined,
      drain: async () => undefined,
      complete: (jobNames, jobId, reference, completion) =>
        node.governor.completeWaiting(
          scope,
          jobNames,
          jobId,
          reference,
          completion,
        ),
      started: (jobName, jobId) =>
        node.governor.whenStarted(scope, jobName, jobId),
    });
    const handle = legacy.registerTarget({
      type: 'export',
      title: 'Export',
      validate: () => ({ valid: true }),
      start: async (_config, { occurrenceId }) => {
        await handle.reportCompletion(
          occurrenceId,
          { type: 'task', id: '9' },
          { status: 'succeeded', result: { files: 1 } },
        );
        return { state: 'accepted', reference: { type: 'task', id: '9' } };
      },
    });
    legacy.defineSchedule({
      key: 'exports:fast',
      title: 'Fast export',
      schedule: { cron: '0 3 * * *' },
      target: { type: 'export', config: {} },
    });
    const executor = node.executor(scope);
    for (const job of legacy.jobs()) await executor.addJob(job);
    await executor.setup();
    const ended = node.recorded('ScheduleEnd');
    const { jobId } = await executor.triggerNow('exports%3Afast');
    await ended;
    const id = occurrenceIdOf(
      definitionIdOf('main', scope, 'exports%3Afast'),
      jobId,
    );
    const row = (await occurrences(db.database)).find((item) => item.id === id);
    expect(row).toMatchObject({ status: 'succeeded' });
    expect(JSON.parse(String(row!.resultSummary))).toEqual({ files: 1 });
  });
});
