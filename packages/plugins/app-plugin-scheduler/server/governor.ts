import { createHash, randomUUID } from 'node:crypto';

import type { DatabaseManager, Row } from '@nocobase/db';
import type {
  JobsLogger,
  LocalizedLabel,
  RegisteredScheduleDescriptor,
  ScheduleEvent,
  ScheduleExecutor,
  ScheduleGovernor,
  ScheduleOverlapPolicy,
  ScheduleTriggerKind,
} from '@nocobase/jobs';

import { redactReason, redactSummary } from './redact.js';
import {
  DEFINITIONS,
  OCCURRENCES,
  dateOf,
  definitionIdOf,
  leaseLost,
  occurrenceIdOf,
  type DefinitionLease,
  type DefinitionRow,
  type OccurrenceRow,
} from './store.js';

/** How long a firing's lease lasts without a heartbeat: another instance may take the schedule over after it. */
export const LEASE_TTL_MS = 60_000;
/** How often a running firing renews its lease: three beats fit in one lease, so two may be lost. */
export const HEARTBEAT_INTERVAL_MS = 20_000;
/** Below this interval a visible schedule writes too much history; registering one logs a warning. */
export const MIN_VISIBLE_INTERVAL_MS = 60_000;
/** How many times the run count compare-and-set retries a concurrent change. */
const RUN_COUNT_ATTEMPTS = 5;
/** Definitions written by the control plane carry this in the columns `defineSchedule` used for its target. */
const JOB_TARGET = 'job';

/** What the governor knows about a registered schedule. */
interface Registration {
  readonly id: string;
  readonly scope: string;
  readonly jobName: string;
  readonly overlap: ScheduleOverlapPolicy;
  readonly definitionHash: string;
}

/** A lease this process holds for one firing. */
interface Lease {
  readonly occurrenceId: string;
  readonly scheduleId: string;
  readonly token: string;
  readonly overlap: ScheduleOverlapPolicy;
  timer?: ReturnType<typeof setTimeout>;
  stopped: boolean;
  /** Settles once the firing's terminal event has been handled, written or not. */
  readonly settled: Promise<void>;
  settle(): void;
}

export interface SchedulerGovernorOptions {
  readonly database: () => DatabaseManager;
  readonly appName: string;
  readonly logger?: JobsLogger;
  readonly now?: () => Date;
  readonly leaseTtlMs?: number;
  readonly heartbeatIntervalMs?: number;
  /** The executor of a scope in this process, to remove the rules of archived schedules. */
  readonly findExecutor?: (scope: string) => ScheduleExecutor | undefined;
}

/** The firing a manual run or retry enqueued. */
export interface ManualRun {
  readonly occurrenceId: string;
  readonly jobId: string;
}

const key = (scope: string, jobName: string) => `${scope}\0${jobName}`;

const updated = (result: { updatedCount?: number }) =>
  (result.updatedCount ?? 0) > 0;

function stableStringify(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value))
    return `[${value.map((child) => stableStringify(child)).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, child]) => child !== undefined && typeof child !== 'function')
      .sort(([left], [right]) => left.localeCompare(right))
      .map(
        ([name, child]) => `${JSON.stringify(name)}:${stableStringify(child)}`,
      )
      .join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

function labelColumns(label: LocalizedLabel | undefined): {
  text?: string;
  i18n: string | null;
} {
  if (label === undefined) return { i18n: null };
  if (typeof label === 'string') return { text: label, i18n: null };
  return { i18n: JSON.stringify({ key: label.key, ns: label.ns }) };
}

/**
 * The Scheduler's control plane on the application's jobs service. Every schedule registered with
 * `meta.visibility` `system` or `business` reaches it:
 *
 * - `onBeforeWrite` records the definition and answers whether its rule belongs in the backend (an administrator may
 *   have paused it) and how much of its `limit` remains.
 * - `onScopeReady` archives the definitions of a scope its code no longer registers.
 * - `onBeforeRun` keeps a schedule with `overlap: 'skip'` to one firing across instances: the firing takes a lease on
 *   the definition row with one conditional update, renews it every {@link HEARTBEAT_INTERVAL_MS} and releases it
 *   when it ends. A lease not renewed for {@link LEASE_TTL_MS} may be taken over by the next firing, which marks the
 *   lost one `interrupted`.
 * - `onEvent` records each firing. A firing's terminal state is written only while its lease token still matches, so
 *   a process that comes back from a long pause cannot overwrite what the instance that took over wrote.
 *
 * It needs the database only once a schedule is written or fires, so it can be attached while the application
 * registers its providers, before any of them starts.
 */
export class SchedulerGovernor implements ScheduleGovernor {
  private readyPromise: Promise<boolean> | undefined;
  private readonly registrations = new Map<string, Registration>();
  private readonly leases = new Map<string, Lease>();
  private readonly now: () => Date;
  private readonly leaseTtlMs: number;
  private readonly heartbeatIntervalMs: number;
  private warnedUnavailable = false;

  public constructor(private readonly options: SchedulerGovernorOptions) {
    this.now = options.now ?? (() => new Date());
    this.leaseTtlMs = options.leaseTtlMs ?? LEASE_TTL_MS;
    this.heartbeatIntervalMs =
      options.heartbeatIntervalMs ?? HEARTBEAT_INTERVAL_MS;
  }

  private get appName(): string {
    return this.options.appName;
  }

  private db(): DatabaseManager {
    return this.options.database();
  }

  /**
   * Whether the Scheduler's tables can be used. Shared by every caller and retried after a failure, so neither the
   * order providers start in nor a database that is not ready yet stops another plugin's schedules from running.
   */
  public ensureReady(): Promise<boolean> {
    this.readyPromise ??= this.db()
      .query()
      .selectFrom(DEFINITIONS)
      .select('id')
      .limit(1)
      .execute()
      .then(
        () => true,
        (error: unknown) => {
          this.readyPromise = undefined;
          if (!this.warnedUnavailable) {
            this.warnedUnavailable = true;
            this.options.logger?.warn(
              { error },
              'Schedules run without the Scheduler control plane: its tables cannot be read',
            );
          }
          return false;
        },
      );
    return this.readyPromise;
  }

  public async onBeforeWrite(
    descriptor: RegisteredScheduleDescriptor,
  ): Promise<{ readonly enabled: boolean; readonly remainingLimit?: number }> {
    if (!(await this.ensureReady())) return { enabled: true };
    const { scope, backendName, job } = descriptor;
    const meta = job.meta ?? {};
    const visibility = meta.visibility === 'system' ? 'system' : 'business';
    const overlap = meta.overlap === 'allow' ? 'allow' : 'skip';
    const pausable = meta.pausable === true;
    const manualTrigger = meta.manualTrigger === true;
    const options = job.options;
    if (options.every !== undefined && options.every < MIN_VISIBLE_INTERVAL_MS)
      this.options.logger?.warn(
        { scope, jobName: job.name, every: options.every },
        'A schedule shown on the administration page fires more often than once a minute; leave meta.visibility out for frequent internal polling',
      );
    const title = labelColumns(meta.title);
    const description = labelColumns(meta.description);
    const definitionHash = createHash('sha256')
      .update(
        stableStringify({
          options,
          payload: job.payload,
          meta: { ...meta, visibility, overlap, pausable, manualTrigger },
        }),
      )
      .digest('hex');
    const now = this.now();
    const columns = {
      scope,
      jobName: job.name,
      backendName,
      visibility,
      title: title.text ?? job.name,
      titleI18n: title.i18n,
      description: description.text ?? null,
      descriptionI18n: description.i18n,
      cron: options.cron ?? '',
      everyMs: options.every ?? null,
      timezone: options.tz ?? 'UTC',
      fromDate: options.startDate ?? null,
      toDate: options.endDate ?? null,
      runLimit: options.limit ?? null,
      overlap,
      pausable,
      manualTrigger,
      definitionHash,
      lifecycleState: 'active',
      inactiveReason: null,
      deactivatedAt: null,
      syncStatus: 'synced',
      syncError: null,
      updatedAt: now,
    };
    let existing = await this.findDefinition(scope, job.name);
    if (!existing) {
      const id = definitionIdOf(this.appName, scope, job.name);
      try {
        await this.db()
          .query()
          .insertInto(DEFINITIONS)
          .values({
            ...columns,
            id,
            appName: this.appName,
            key: `${scope}:${job.name}`,
            sourceType: 'code',
            enabled: true,
            targetType: JOB_TARGET,
            targetConfig: JSON.stringify({}),
            lastSeenManifest: definitionHash,
            nextRunAt: null,
            lastRunAt: null,
            runCount: 0,
            appliedLimit: null,
            lastOccurrenceId: null,
            createdAt: now,
          })
          .execute();
      } catch (error) {
        // Another instance registered it first.
        existing = await this.findDefinition(scope, job.name);
        if (!existing) throw error;
      }
    }
    // A schedule the code no longer lets an administrator pause cannot stay paused: nothing could switch it on.
    const enabled = existing
      ? !pausable || Boolean(Number(existing.enabled))
      : true;
    const id = existing?.id ?? definitionIdOf(this.appName, scope, job.name);
    if (existing)
      await this.db()
        .query()
        .updateTable(DEFINITIONS)
        .set({ ...columns, enabled })
        .where('id', '=', id)
        .execute();
    this.registrations.set(key(scope, job.name), {
      id,
      scope,
      jobName: job.name,
      overlap,
      definitionHash,
    });
    const runCount = Number(existing?.runCount ?? 0);
    return {
      enabled,
      ...(options.limit !== undefined
        ? { remainingLimit: Math.max(options.limit - runCount, 0) }
        : {}),
    };
  }

  /** Archives the definitions of `scope` its code no longer registers; returns their job names. */
  public async onScopeReady(
    scope: string,
    activeJobNames: readonly string[],
  ): Promise<void> {
    if (!(await this.ensureReady())) return;
    const active = new Set(activeJobNames);
    const rows = await this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['id', 'jobName'])
      .where('appName', '=', this.appName)
      .where('scope', '=', scope)
      .where('sourceType', '=', 'code')
      .where('lifecycleState', '=', 'active')
      .execute<Pick<DefinitionRow, 'id' | 'jobName'>>();
    const removed = rows.filter((row) => !active.has(String(row.jobName)));
    await this.archive(
      removed.map((row) => row.id),
      'definition_removed',
    );
    if (removed.length)
      this.options.logger?.info(
        { scope, jobNames: removed.map((row) => row.jobName) },
        'Archived schedules their code no longer registers',
      );
    // The executor calls this while it sets up, so its rules can only be removed once that finishes: removeJob()
    // waits for the setup in progress. Awaiting it here would wait for itself.
    const executor = this.options.findExecutor?.(scope);
    for (const row of removed)
      void Promise.resolve()
        .then(() => executor?.removeJob(String(row.jobName)))
        .catch((error: unknown) =>
          this.options.logger?.warn(
            { error, scope, jobName: row.jobName },
            'Could not remove the rule of an archived schedule',
          ),
        );
  }

  /**
   * Archives every active definition no loaded plugin registers, after a full start. Returns them, so their rules can
   * be removed from the backend.
   */
  public async archiveUnregistered(
    registered: readonly RegisteredScheduleDescriptor[],
  ): Promise<{ scope: string; jobName: string }[]> {
    if (!(await this.ensureReady())) return [];
    const active = new Set(
      registered
        .filter(
          ({ job }) => (job.meta?.visibility ?? 'internal') !== 'internal',
        )
        .map(({ scope, job }) => key(scope, job.name)),
    );
    const rows = await this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['id', 'scope', 'jobName'])
      .where('appName', '=', this.appName)
      .where('sourceType', '=', 'code')
      .where('lifecycleState', '=', 'active')
      .execute<Pick<DefinitionRow, 'id' | 'scope' | 'jobName'>>();
    const orphans = rows.filter(
      (row) => !active.has(key(String(row.scope), String(row.jobName))),
    );
    await this.archive(
      orphans.map((row) => row.id),
      'plugin_removed',
    );
    return orphans.map((row) => ({
      scope: String(row.scope),
      jobName: String(row.jobName),
    }));
  }

  private async archive(ids: readonly string[], reason: string): Promise<void> {
    if (!ids.length) return;
    const now = this.now();
    await this.db()
      .query()
      .updateTable(DEFINITIONS)
      .set({
        lifecycleState: 'inactive',
        inactiveReason: reason,
        deactivatedAt: now,
        nextRunAt: null,
        updatedAt: now,
      })
      .where('appName', '=', this.appName)
      .where('id', 'in', [...ids])
      .where('lifecycleState', '=', 'active')
      .execute();
    for (const [name, registration] of this.registrations)
      if (ids.includes(registration.id)) this.registrations.delete(name);
  }

  public async onBeforeRun(input: {
    readonly scope: string;
    readonly jobName: string;
    readonly jobId: string;
    readonly trigger: ScheduleTriggerKind;
    readonly overlap: ScheduleOverlapPolicy;
  }): Promise<'run' | 'skip'> {
    const registration = await this.registration(input.scope, input.jobName);
    if (!registration) return 'run';
    const occurrenceId = occurrenceIdOf(registration.id, input.jobId);
    // A retry of a firing this process ran (attempts > 1 reuse the job id): wait until the attempt before it has been
    // recorded and its lease released, so the retry neither meets its own lease nor is overwritten by it.
    const previous = this.leases.get(occurrenceId);
    if (previous) await previous.settled;
    const token = randomUUID();
    if (input.overlap === 'allow') {
      // Each firing holds its own lease on its occurrence, written when it starts; nothing to contend for here.
      this.leases.set(
        occurrenceId,
        this.createLease(occurrenceId, registration.id, token, 'allow'),
      );
      return 'run';
    }
    const acquired = await this.acquire(
      registration.id,
      occurrenceId,
      token,
      previous?.token,
    );
    if (!acquired) return 'skip';
    const lease = this.createLease(
      occurrenceId,
      registration.id,
      token,
      'skip',
    );
    this.leases.set(occurrenceId, lease);
    this.startHeartbeat(lease);
    return 'run';
  }

  /**
   * Takes the definition's lease with one conditional update on its primary key. When another firing holds it, the
   * lease is taken over only once it expired, and the firing that held it is marked `interrupted`, in one transaction
   * that locks the definition before the occurrence, as releasing does.
   */
  private async acquire(
    scheduleId: string,
    occurrenceId: string,
    token: string,
    ownToken: string | undefined,
  ): Promise<boolean> {
    const now = this.now();
    const lease = {
      activeLeaseToken: token,
      activeOccurrenceId: occurrenceId,
      leaseExpiresAt: new Date(now.getTime() + this.leaseTtlMs),
    };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const taken = await this.db()
        .query()
        .updateTable(DEFINITIONS)
        .set(lease)
        .where('id', '=', scheduleId)
        .where('appName', '=', this.appName)
        .where('activeLeaseToken', 'is', null)
        .execute();
      if (updated(taken)) return true;
      const held = await this.db()
        .query()
        .selectFrom<DefinitionRow>(DEFINITIONS)
        .select(['activeLeaseToken', 'activeOccurrenceId', 'leaseExpiresAt'])
        .where('id', '=', scheduleId)
        .executeTakeFirst<DefinitionRow>();
      if (!held) return true;
      // Released between the two statements: try again.
      if (!held.activeLeaseToken) continue;
      const expiresAt = dateOf(held.leaseExpiresAt);
      const own = ownToken !== undefined && held.activeLeaseToken === ownToken;
      if (!own && expiresAt && expiresAt.getTime() > now.getTime())
        return false;
      return this.db().transaction(async (connection) => {
        let takeover = connection.query
          .updateTable(DEFINITIONS)
          .set(lease)
          .where('id', '=', scheduleId)
          .where('activeLeaseToken', '=', held.activeLeaseToken!);
        if (!own) takeover = takeover.where('leaseExpiresAt', '<=', now);
        if (!updated(await takeover.execute())) return false;
        if (held.activeOccurrenceId && held.activeOccurrenceId !== occurrenceId)
          await connection.query
            .updateTable(OCCURRENCES)
            .set({
              status: 'interrupted',
              reason: 'lease-expired',
              finishedAt: now,
              leaseExpiresAt: null,
              updatedAt: now,
            })
            .where('id', '=', held.activeOccurrenceId)
            .where('status', 'in', ['running', 'pending'])
            .where('leaseToken', '=', held.activeLeaseToken!)
            .execute();
        if (!own)
          this.options.logger?.warn(
            { scheduleId, previousOccurrenceId: held.activeOccurrenceId },
            'Took over a schedule whose running firing stopped renewing its lease',
          );
        return true;
      });
    }
    return false;
  }

  private createLease(
    occurrenceId: string,
    scheduleId: string,
    token: string,
    overlap: ScheduleOverlapPolicy,
  ): Lease {
    let settle!: () => void;
    const settled = new Promise<void>((resolve) => {
      settle = resolve;
    });
    return {
      occurrenceId,
      scheduleId,
      token,
      overlap,
      stopped: false,
      settled,
      settle,
    };
  }

  private startHeartbeat(lease: Lease): void {
    if (lease.stopped || lease.timer) return;
    const beat = async () => {
      lease.timer = undefined;
      if (lease.stopped) return;
      const expires = new Date(this.now().getTime() + this.leaseTtlMs);
      try {
        const result =
          lease.overlap === 'skip'
            ? await this.db()
                .query()
                .updateTable(DEFINITIONS)
                .set({ leaseExpiresAt: expires })
                .where('id', '=', lease.scheduleId)
                .where('activeLeaseToken', '=', lease.token)
                .execute()
            : await this.db()
                .query()
                .updateTable(OCCURRENCES)
                .set({ leaseExpiresAt: expires })
                .where('id', '=', lease.occurrenceId)
                .where('leaseToken', '=', lease.token)
                .where('status', '=', 'running')
                .execute();
        if (!updated(result)) {
          // Taken over after a long pause: this firing no longer owns the schedule and stops renewing.
          lease.stopped = true;
          this.options.logger?.warn(
            { scheduleId: lease.scheduleId, occurrenceId: lease.occurrenceId },
            'A running firing lost its schedule lease; its outcome will not be recorded',
          );
          return;
        }
      } catch (error) {
        // A database blip: keep beating, the lease has two more beats of margin.
        this.options.logger?.warn(
          { error, occurrenceId: lease.occurrenceId },
          'Could not renew a schedule lease',
        );
      }
      if (!lease.stopped) this.schedule(lease, beat);
    };
    this.schedule(lease, beat);
  }

  private schedule(lease: Lease, beat: () => Promise<void>): void {
    lease.timer = setTimeout(() => void beat(), this.heartbeatIntervalMs);
    lease.timer.unref?.();
  }

  private stopLease(lease: Lease): void {
    lease.stopped = true;
    if (lease.timer) clearTimeout(lease.timer);
    lease.timer = undefined;
  }

  public async onEvent(event: ScheduleEvent): Promise<void> {
    const registration = await this.registration(event.scope, event.jobName);
    if (!registration) return;
    const occurrenceId = occurrenceIdOf(registration.id, event.jobId);
    const lease = this.leases.get(occurrenceId);
    switch (event.name) {
      case 'ScheduleStart':
        return this.recordStart(registration, occurrenceId, event, lease);
      case 'ScheduleSkipped':
        return this.recordSkipped(registration, occurrenceId, event);
      case 'ScheduleEnd':
      case 'ScheduleError':
        // The timer stops first, so a failed write below can never keep the schedule leased.
        if (lease) this.stopLease(lease);
        try {
          return await this.recordFinish(
            registration,
            occurrenceId,
            event,
            lease,
          );
        } finally {
          if (lease && this.leases.get(occurrenceId) === lease) {
            this.leases.delete(occurrenceId);
            lease.settle();
          }
        }
    }
  }

  private async recordStart(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    lease: Lease | undefined,
  ): Promise<void> {
    const now = this.now();
    if (lease?.overlap === 'skip') {
      // The firing may have been taken over between taking its lease and this event being delivered.
      const held = await this.db()
        .query()
        .selectFrom<DefinitionRow>(DEFINITIONS)
        .select(['activeLeaseToken'])
        .where('id', '=', registration.id)
        .executeTakeFirst<DefinitionRow>();
      if (held?.activeLeaseToken !== lease.token) {
        this.stopLease(lease);
        this.options.logger?.warn(
          { scheduleId: registration.id, occurrenceId },
          'A firing lost its schedule lease before it was recorded',
        );
        return;
      }
    }
    const leaseColumns = {
      leaseToken: lease?.token ?? null,
      leaseExpiresAt:
        lease?.overlap === 'allow'
          ? new Date(now.getTime() + this.leaseTtlMs)
          : null,
    };
    const existing = await this.findOccurrence(occurrenceId);
    if (!existing) {
      const inserted = await this.insertOnce({
        id: occurrenceId,
        scheduleId: registration.id,
        definitionHash: registration.definitionHash,
        status: 'running',
        reason: null,
        targetType: JOB_TARGET,
        resultSummary: null,
        executionCount: 1,
        scheduledAt: event.scheduledAt,
        startedAt: event.runAt,
        lastStartedAt: event.runAt,
        finishedAt: null,
        createdAt: now,
        updatedAt: now,
        triggerType: event.trigger,
        durationMs: null,
        triggeredByUserId: null,
        ...leaseColumns,
      });
      if (!inserted)
        return this.recordStart(registration, occurrenceId, event, lease);
    } else {
      // A manual run waiting for a worker, a retried attempt or a firing taken over: it starts (again) here.
      await this.db()
        .query()
        .updateTable(OCCURRENCES)
        .set({
          status: 'running',
          reason: null,
          resultSummary: null,
          finishedAt: null,
          durationMs: null,
          executionCount: Number(existing.executionCount ?? 0) + 1,
          lastStartedAt: event.runAt,
          ...(existing.status === 'pending' ? { startedAt: event.runAt } : {}),
          updatedAt: now,
          ...leaseColumns,
        })
        .where('id', '=', occurrenceId)
        .where((eb) =>
          lease
            ? eb.or([
                eb('leaseToken', 'is', null),
                eb('leaseToken', '<>', lease.token),
              ])
            : eb('leaseToken', 'is', null),
        )
        .execute();
    }
    if (lease?.overlap === 'allow') this.startHeartbeat(lease);
    await this.countRun(registration.id, occurrenceId, event.runAt);
    await this.advanceNextRun(registration.id, event.nextRunAt);
  }

  /**
   * Counts a firing once on its definition. The query builder has no arithmetic, so the increment is a compare-and-set
   * on the count it read; it matches only while `lastOccurrenceId` is another occurrence, so a redelivered start is
   * not counted twice.
   */
  private async countRun(
    scheduleId: string,
    occurrenceId: string,
    runAt: Date,
  ): Promise<void> {
    for (let attempt = 0; attempt < RUN_COUNT_ATTEMPTS; attempt += 1) {
      const row = await this.db()
        .query()
        .selectFrom<DefinitionRow>(DEFINITIONS)
        .select(['runCount', 'lastOccurrenceId'])
        .where('id', '=', scheduleId)
        .executeTakeFirst<DefinitionRow>();
      if (!row || row.lastOccurrenceId === occurrenceId) return;
      const runCount = Number(row.runCount ?? 0);
      const result = await this.db()
        .query()
        .updateTable(DEFINITIONS)
        .set({
          runCount: runCount + 1,
          lastRunAt: runAt,
          lastOccurrenceId: occurrenceId,
          updatedAt: this.now(),
        })
        .where('id', '=', scheduleId)
        .where('runCount', '=', runCount)
        .where((eb) =>
          eb.or([
            eb('lastOccurrenceId', 'is', null),
            eb('lastOccurrenceId', '<>', occurrenceId),
          ]),
        )
        .execute();
      if (updated(result)) return;
    }
    this.options.logger?.warn(
      { scheduleId, occurrenceId },
      'Could not count a schedule firing: its definition kept changing',
    );
  }

  /** Moves the planned next firing forward only, and only while the schedule is switched on. */
  private async advanceNextRun(
    scheduleId: string,
    nextRunAt: Date | undefined,
  ): Promise<void> {
    if (!nextRunAt) return;
    await this.db()
      .query()
      .updateTable(DEFINITIONS)
      .set({ nextRunAt })
      .where('id', '=', scheduleId)
      .where('enabled', '=', true)
      .where('lifecycleState', '=', 'active')
      .where((eb) =>
        eb.or([eb('nextRunAt', 'is', null), eb('nextRunAt', '<', nextRunAt)]),
      )
      .execute();
  }

  private async recordSkipped(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
  ): Promise<void> {
    const now = this.now();
    const values = {
      status: 'skipped',
      reason: event.reason ?? 'overlap',
      finishedAt: now,
      durationMs: event.durationMs ?? 0,
      updatedAt: now,
    };
    const existing = await this.findOccurrence(occurrenceId);
    if (!existing)
      await this.insertOnce({
        id: occurrenceId,
        scheduleId: registration.id,
        definitionHash: registration.definitionHash,
        resultSummary: null,
        targetType: JOB_TARGET,
        executionCount: 0,
        scheduledAt: event.scheduledAt,
        startedAt: event.runAt,
        lastStartedAt: event.runAt,
        createdAt: now,
        triggerType: event.trigger,
        triggeredByUserId: null,
        leaseToken: null,
        leaseExpiresAt: null,
        ...values,
      });
    // A manual run that met a running firing; any other existing row belongs to the firing that is running.
    else if (existing.status === 'pending')
      await this.db()
        .query()
        .updateTable(OCCURRENCES)
        .set(values)
        .where('id', '=', occurrenceId)
        .where('status', '=', 'pending')
        .execute();
    await this.advanceNextRun(registration.id, event.nextRunAt);
  }

  private async recordFinish(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    lease: Lease | undefined,
  ): Promise<void> {
    const now = this.now();
    const status =
      event.name === 'ScheduleEnd'
        ? 'succeeded'
        : event.reason === 'interrupted'
          ? 'interrupted'
          : 'failed';
    const reason =
      event.name === 'ScheduleEnd'
        ? null
        : event.reason === 'execute-failed' || event.reason === undefined
          ? redactReason(event.error?.message || 'execute-failed')
          : redactReason(event.reason);
    const values = {
      status,
      reason,
      resultSummary: redactSummary(event.result),
      durationMs: event.durationMs ?? null,
      finishedAt: now,
      leaseExpiresAt: null,
      updatedAt: now,
    };
    if (lease?.overlap === 'skip') {
      const written = await this.db().transaction(async (connection) => {
        // Definition first, then occurrence: the order a takeover locks them in.
        const released = await connection.query
          .updateTable(DEFINITIONS)
          .set({
            activeLeaseToken: null,
            activeOccurrenceId: null,
            leaseExpiresAt: null,
          })
          .where('id', '=', registration.id)
          .where('activeLeaseToken', '=', lease.token)
          .execute();
        if (!updated(released)) return 'stale' as const;
        const finished = await connection.query
          .updateTable(OCCURRENCES)
          .set(values)
          .where('id', '=', occurrenceId)
          .where('leaseToken', '=', lease.token)
          .where('status', '=', 'running')
          .execute();
        return updated(finished) ? ('written' as const) : ('missing' as const);
      });
      if (written === 'stale') {
        this.options.logger?.warn(
          { scheduleId: registration.id, occurrenceId, status },
          'Discarded the outcome of a firing that lost its schedule lease',
        );
        return this.advanceNextRun(registration.id, event.nextRunAt);
      }
      if (written === 'missing')
        await this.recordWithoutStart(
          registration,
          occurrenceId,
          event,
          values,
        );
    } else if (lease) {
      const finished = await this.db()
        .query()
        .updateTable(OCCURRENCES)
        .set(values)
        .where('id', '=', occurrenceId)
        .where('leaseToken', '=', lease.token)
        .where('status', '=', 'running')
        .execute();
      if (!updated(finished)) {
        const existing = await this.findOccurrence(occurrenceId);
        if (existing && existing.status !== 'pending') {
          this.options.logger?.warn(
            { scheduleId: registration.id, occurrenceId, status },
            'Discarded the outcome of a firing whose run was already closed',
          );
          return this.advanceNextRun(registration.id, event.nextRunAt);
        }
        await this.recordWithoutStart(
          registration,
          occurrenceId,
          event,
          values,
        );
      }
    } else {
      // No lease: the control plane could not be reached before the firing (`onBeforeRun` failed), so its start was
      // never recorded. The outcome is still written.
      await this.recordWithoutStart(registration, occurrenceId, event, values);
    }
    await this.advanceNextRun(registration.id, event.nextRunAt);
  }

  /** Records a terminal outcome whose start is missing: a new row, or a manual run still pending. */
  private async recordWithoutStart(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    values: Record<string, unknown>,
  ): Promise<void> {
    const existing = await this.findOccurrence(occurrenceId);
    if (existing) {
      if (existing.status === 'pending' || existing.status === 'running')
        await this.db()
          .query()
          .updateTable(OCCURRENCES)
          .set({ ...values, leaseToken: null })
          .where('id', '=', occurrenceId)
          .where('status', 'in', ['pending', 'running'])
          .where('leaseToken', 'is', null)
          .execute();
      return;
    }
    const now = this.now();
    await this.insertOnce({
      id: occurrenceId,
      scheduleId: registration.id,
      definitionHash: registration.definitionHash,
      targetType: JOB_TARGET,
      executionCount: 1,
      scheduledAt: event.scheduledAt,
      startedAt: event.runAt,
      lastStartedAt: event.runAt,
      createdAt: now,
      triggerType: event.trigger,
      triggeredByUserId: null,
      leaseToken: null,
      ...values,
    });
    await this.countRun(registration.id, occurrenceId, event.runAt);
  }

  /**
   * Records a manual run before it is enqueued, so whichever instance runs it finds who asked for it. The row stays
   * `pending` until the firing starts.
   */
  public async recordManual(
    definition: Pick<DefinitionRow, 'id' | 'definitionHash'>,
    userId: string | undefined,
  ): Promise<ManualRun> {
    const jobId = randomUUID();
    const occurrenceId = occurrenceIdOf(definition.id, jobId);
    const now = this.now();
    await this.db()
      .query()
      .insertInto(OCCURRENCES)
      .values({
        id: occurrenceId,
        scheduleId: definition.id,
        definitionHash: definition.definitionHash,
        status: 'pending',
        reason: null,
        targetType: JOB_TARGET,
        resultSummary: null,
        executionCount: 0,
        scheduledAt: now,
        startedAt: now,
        lastStartedAt: now,
        finishedAt: null,
        createdAt: now,
        updatedAt: now,
        triggerType: 'manual',
        durationMs: null,
        triggeredByUserId: userId ?? null,
        leaseToken: null,
        leaseExpiresAt: null,
      })
      .execute();
    return { occurrenceId, jobId };
  }

  /** Withdraws a manual run that could not be enqueued. */
  public async discardManual(occurrenceId: string): Promise<void> {
    await this.db()
      .query()
      .deleteFrom(OCCURRENCES)
      .where('id', '=', occurrenceId)
      .where('status', '=', 'pending')
      .execute();
  }

  /**
   * Closes a `running` firing whose lease is lost as `interrupted`, releasing the definition's lease when that firing
   * still names it, in the order a takeover locks them. Returns whether the run is closed now.
   */
  public async closeExpired(
    occurrence: OccurrenceRow & DefinitionLease,
  ): Promise<boolean> {
    if (occurrence.status !== 'running') return true;
    const now = this.now();
    const lost = leaseLost(
      occurrence,
      {
        overlap: occurrence.definitionOverlap,
        activeOccurrenceId: occurrence.definitionActiveOccurrenceId,
        leaseExpiresAt: occurrence.definitionLeaseExpiresAt,
      },
      now,
    );
    if (!lost) return false;
    await this.db().transaction(async (connection) => {
      if (occurrence.leaseToken)
        await connection.query
          .updateTable(DEFINITIONS)
          .set({
            activeLeaseToken: null,
            activeOccurrenceId: null,
            leaseExpiresAt: null,
          })
          .where('id', '=', occurrence.scheduleId)
          .where('activeLeaseToken', '=', occurrence.leaseToken)
          .where('leaseExpiresAt', '<=', now)
          .execute();
      let close = connection.query
        .updateTable(OCCURRENCES)
        .set({
          status: 'interrupted',
          reason: 'lease-expired',
          finishedAt: now,
          leaseExpiresAt: null,
          updatedAt: now,
        })
        .where('id', '=', occurrence.id)
        .where('status', '=', 'running');
      close = occurrence.leaseToken
        ? close.where('leaseToken', '=', occurrence.leaseToken)
        : close.where('leaseToken', 'is', null);
      await close.execute();
    });
    return true;
  }

  /** Stops renewing every lease this process holds; the firings' terminal events still record them. */
  public stopHeartbeats(): void {
    for (const lease of this.leases.values()) this.stopLease(lease);
  }

  private async registration(
    scope: string,
    jobName: string,
  ): Promise<Registration | undefined> {
    const cached = this.registrations.get(key(scope, jobName));
    if (cached) return cached;
    if (!(await this.ensureReady())) return undefined;
    const row = await this.findDefinition(scope, jobName);
    if (!row) return undefined;
    const registration: Registration = {
      id: row.id,
      scope,
      jobName,
      overlap: row.overlap === 'allow' ? 'allow' : 'skip',
      definitionHash: row.definitionHash,
    };
    this.registrations.set(key(scope, jobName), registration);
    return registration;
  }

  private findDefinition(
    scope: string,
    jobName: string,
  ): Promise<DefinitionRow | undefined> {
    return this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .selectAll()
      .where('appName', '=', this.appName)
      .where('scope', '=', scope)
      .where('jobName', '=', jobName)
      .executeTakeFirst<DefinitionRow>();
  }

  private findOccurrence(id: string): Promise<OccurrenceRow | undefined> {
    return this.db()
      .query()
      .selectFrom<OccurrenceRow>(OCCURRENCES)
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst<OccurrenceRow>();
  }

  /**
   * Inserts an occurrence and reports whether this call created it. A primary key conflict surfaces differently on
   * every dialect, so a failed insert is resolved by looking for the row it collided with.
   */
  private async insertOnce(row: Row): Promise<boolean> {
    if (await this.findOccurrence(String(row.id))) return false;
    try {
      await this.db().query().insertInto(OCCURRENCES).values(row).execute();
      return true;
    } catch (error) {
      if (await this.findOccurrence(String(row.id))) return false;
      throw error;
    }
  }
}
