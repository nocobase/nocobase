import { createHash, randomUUID } from 'node:crypto';

import type { DatabaseManager, Row } from '@nocobase/db';
import type {
  JobsLogger,
  LocalizedLabel,
  RegisteredScheduleDescriptor,
  ScheduleEvent,
  ScheduleExecutor,
  ScheduleGovernor,
  ScheduleSetupContext,
  ScheduleOverlapPolicy,
  ScheduleTriggerKind,
} from '@nocobase/jobs';

import type { OccurrenceStatus } from '../shared/types.js';
import { MAX_SUMMARY_BYTES, redactReason, redactSummary } from './redact.js';
import {
  DEFINITIONS,
  OCCURRENCES,
  dateOf,
  definitionIdOf,
  leaseLost,
  leaseOf,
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
/** How many times the first read of the Scheduler's tables is tried before the registration fails. */
const READY_ATTEMPTS = 3;
const READY_RETRY_MS = 200;
/** Definitions written by the control plane carry this in the columns `defineSchedule` used for its target. */
const JOB_TARGET = 'job';

/**
 * A job may end a firing with an outcome other than success by returning it under this key, as the deprecated
 * `defineSchedule()` targets do: `waiting` for work that reports its result later, `skipped` for a firing that did
 * nothing.
 */
export const SCHEDULE_OUTCOME: unique symbol = Symbol.for(
  '@nocobase/app-plugin-scheduler/outcome',
);

export interface ScheduleOutcome {
  readonly status: 'waiting' | 'skipped';
  readonly reason?: string;
  /** What a `waiting` firing waits for: its result is accepted only when reported for this reference. */
  readonly reference?: ScheduleReference;
}

/** The external work a waiting firing started, such as `{ type: 'task', id: '7' }`. */
export interface ScheduleReference {
  readonly type: string;
  readonly id: string;
}

/** The result of a firing that ended `waiting`, reported later. */
export interface ScheduleCompletion {
  readonly status: 'succeeded' | 'failed' | 'cancelled' | 'timed_out';
  readonly reason?: string;
  readonly result?: Readonly<Record<string, unknown>>;
}

/** The Scheduler's tables could not be read, so it cannot tell whether a schedule may run. */
export class SchedulerUnavailableError extends Error {
  public constructor(cause: unknown) {
    super('The Scheduler cannot read its schedules from the database.', {
      cause,
    });
    this.name = 'SchedulerUnavailableError';
  }
}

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
  /** Settles once the firing's start has been handled: `true` when it was recorded under this lease. */
  readonly started: Promise<boolean>;
  start(recorded: boolean): void;
  /** Settles once the firing's terminal event has been handled, written or not. */
  readonly settled: Promise<void>;
  settle(): void;
}

/** A reported result as it is stored: its reason and summary redacted and bounded like any run's. */
interface StoredCompletion {
  readonly status: ScheduleCompletion['status'];
  readonly reason: string | null;
  /** Absent when the report carried no result, so the run keeps the summary it has. */
  readonly resultSummary?: string | null;
}

/**
 * Reports a former target made before its firing was recorded `waiting`, kept on the run until it is. Each is stored
 * redacted, and all of them together within {@link MAX_SUMMARY_BYTES}.
 */
interface EarlyReport {
  readonly reference: ScheduleReference;
  readonly completion: StoredCompletion;
}

function storedCompletion(completion: ScheduleCompletion): StoredCompletion {
  return {
    status: completion.status,
    reason: redactReason(completion.reason),
    ...(completion.result
      ? { resultSummary: redactSummary(completion.result) }
      : {}),
  };
}

const bytesOf = (value: unknown) =>
  Buffer.byteLength(JSON.stringify(value), 'utf8');

/** The longest reason a report keeps once the kept reports have to be compacted to fit. */
const COMPACT_REASON_LENGTH = 120;

const TRUNCATED_SUMMARY = JSON.stringify({
  truncated: true,
  limit: MAX_SUMMARY_BYTES,
});

/** A report reduced to what settles a run: its reference and status, a short reason and a placeholder summary. */
function compactReport(report: EarlyReport): EarlyReport {
  const { status, reason, resultSummary } = report.completion;
  return {
    reference: report.reference,
    completion: {
      status,
      reason:
        reason && reason.length > COMPACT_REASON_LENGTH
          ? `${reason.slice(0, COMPACT_REASON_LENGTH - 1)}…`
          : reason,
      ...(resultSummary === undefined
        ? {}
        : { resultSummary: resultSummary === null ? null : TRUNCATED_SUMMARY }),
    },
  };
}

/**
 * The kept reports as stored, within {@link MAX_SUMMARY_BYTES}. Over the limit, every report first gives up its summary
 * and the length of its reason, so each keeps the reference and status that settle a run whichever target the run
 * ends up waiting for; only when those alone still exceed it are the oldest reports dropped.
 */
function boundedReports(reports: readonly EarlyReport[]): string {
  if (bytesOf({ reports }) <= MAX_SUMMARY_BYTES)
    return JSON.stringify({ reports });
  let kept = reports.map(compactReport);
  while (kept.length > 1 && bytesOf({ reports: kept }) > MAX_SUMMARY_BYTES)
    kept = kept.slice(1);
  return JSON.stringify({ reports: kept });
}

export const SCHEDULER_SCOPE = '@nocobase/app-plugin-scheduler';

function hasLegacyPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    return false;
  const { definitionHash, target } = payload as Record<string, unknown>;
  return (
    typeof definitionHash === 'string' &&
    target !== null &&
    typeof target === 'object' &&
    'type' in target &&
    typeof target.type === 'string'
  );
}

export interface SchedulerGovernorOptions {
  readonly autoPrune?: () => boolean;
  readonly database: () => DatabaseManager;
  readonly appName: string;
  readonly logger?: JobsLogger;
  readonly now?: () => Date;
  readonly leaseTtlMs?: number;
  readonly heartbeatIntervalMs?: number;
  /** The executor of a scope in this process, to remove the rules of schedules its code no longer registers. */
  readonly findExecutor?: (scope: string) => ScheduleExecutor | undefined;
  /** Every job name a scope registers in this process, internal ones included. */
  readonly registeredNames?: (scope: string) => readonly string[];
}

/** The firing a manual run or retry enqueued. */
export interface ManualRun {
  readonly occurrenceId: string;
  readonly jobId: string;
}

/** The status of a run after {@link SchedulerGovernor.closeExpired}, and whether that call closed it. */
export interface ExpiredClose {
  readonly status: OccurrenceStatus;
  readonly closed: boolean;
}

/** A schedule archived because no loaded plugin registers it, with the backend its rule is on. */
export interface OrphanSchedule {
  readonly scope: string;
  readonly jobName: string;
  readonly backendName: string;
}

const key = (scope: string, jobName: string) => `${scope}\0${jobName}`;

/** Why the skipped firing recorded next for an occurrence was not run, when it was not an overlap. */
const PAUSED = 'paused';

const sameReference = (left: ScheduleReference, right: ScheduleReference) =>
  left.type === right.type && left.id === right.id;

function referenceOf(value: unknown): ScheduleReference | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const { type, id } = value as Record<string, unknown>;
  return typeof type === 'string' && typeof id === 'string'
    ? { type, id }
    : undefined;
}

function earlyReportsOf(value: unknown): readonly EarlyReport[] {
  let parsed: unknown = value;
  if (typeof parsed === 'string')
    try {
      parsed = JSON.parse(parsed) as unknown;
    } catch {
      return [];
    }
  const reports: unknown = (parsed as { reports?: unknown } | null)?.reports;
  if (!Array.isArray(reports)) return [];
  return reports.flatMap((item: unknown) => {
    const report = item as { reference?: unknown; completion?: unknown };
    const reference = referenceOf(report?.reference);
    const completion = report?.completion as StoredCompletion | undefined;
    return reference && typeof completion?.status === 'string'
      ? [{ reference, completion }]
      : [];
  });
}

const updated = (result: { updatedCount?: number }) =>
  (result.updatedCount ?? 0) > 0;

type Query = ReturnType<DatabaseManager['query']>;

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

/** Whether a cron rule fires more often than once a minute: a seconds field other than one fixed second. */
export function firesEverySecond(cron: string | undefined): boolean {
  const fields = cron?.trim().split(/\s+/) ?? [];
  return fields.length === 6 && !/^\d+$/.test(fields[0]);
}

function outcomeOf(result: unknown): ScheduleOutcome | undefined {
  if (!result || typeof result !== 'object') return undefined;
  const outcome = (result as { [SCHEDULE_OUTCOME]?: ScheduleOutcome })[
    SCHEDULE_OUTCOME
  ];
  return outcome?.status === 'waiting' || outcome?.status === 'skipped'
    ? outcome
    : undefined;
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * The Scheduler's control plane on the application's jobs service. Every schedule registered with
 * `meta.visibility` `system` or `business` reaches it:
 *
 * - `onBeforeWrite` records the definition and answers whether its rule belongs in the backend (an administrator may
 *   have paused it) and how many scheduled firings of its `limit` remain.
 * - `onScopeReady` archives the definitions of a scope its code no longer shows, and removes the rules of the ones it
 *   no longer registers at all.
 * - `onBeforeRun` keeps a schedule with `overlap: 'skip'` to one firing across instances: the firing takes a lease on
 *   the definition row with one conditional update, renews it every {@link HEARTBEAT_INTERVAL_MS} and releases it
 *   when it ends. A lease not renewed for {@link LEASE_TTL_MS} may be taken over by the next firing, which marks the
 *   lost one `interrupted`.
 * - `onEvent` records each firing. Its start and its end are written in one transaction with a conditional update of
 *   the lease it holds, so a process that comes back from a long pause cannot overwrite what the instance that took
 *   over wrote.
 *
 * It needs the database only once a schedule is written or fires, so it can be attached while the application
 * registers its providers, before any of them starts. When it cannot read its tables it refuses: a schedule it cannot
 * check is neither written to the backend nor run.
 */
export class SchedulerGovernor implements ScheduleGovernor {
  private readyPromise: Promise<void> | undefined;
  private readonly registrations = new Map<string, Registration>();
  private readonly leases = new Map<string, Lease>();
  /** Why the next skipped firing of an occurrence was not run, when it was not an overlap. */
  private readonly skipReasons = new Map<string, string>();
  private readonly now: () => Date;
  private readonly leaseTtlMs: number;
  private readonly heartbeatIntervalMs: number;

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
   * Reads the Scheduler's tables once, retrying a brief failure. Shared by every caller; after a failure the next
   * caller tries again. A failure is thrown: the registration or firing that needed it does not go ahead unchecked.
   */
  public ensureReady(): Promise<void> {
    this.readyPromise ??= (async () => {
      let failure: unknown;
      for (let attempt = 0; attempt < READY_ATTEMPTS; attempt += 1) {
        if (attempt) await delay(READY_RETRY_MS * attempt);
        try {
          await this.db()
            .query()
            .selectFrom(DEFINITIONS)
            .select('id')
            .limit(1)
            .execute();
          return;
        } catch (error) {
          failure = error;
        }
      }
      this.readyPromise = undefined;
      throw new SchedulerUnavailableError(failure);
    })();
    return this.readyPromise;
  }

  public async onBeforeWrite(
    descriptor: RegisteredScheduleDescriptor,
  ): Promise<{ readonly enabled: boolean; readonly remainingLimit?: number }> {
    await this.ensureReady();
    const { scope, backendName, job } = descriptor;
    const meta = job.meta ?? {};
    const visibility = meta.visibility === 'system' ? 'system' : 'business';
    const overlap = meta.overlap === 'allow' ? 'allow' : 'skip';
    const pausable = meta.pausable === true;
    const manualTrigger = meta.manualTrigger === true;
    const options = job.options;
    if (
      (options.every !== undefined &&
        options.every < MIN_VISIBLE_INTERVAL_MS) ||
      firesEverySecond(options.cron)
    )
      this.options.logger?.warn(
        { scope, jobName: job.name, every: options.every, cron: options.cron },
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
            scheduledCount: 0,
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
    // Only scheduled firings count against the limit: running a schedule by hand does not use up its rule.
    const scheduledCount = Number(existing?.scheduledCount ?? 0);
    return {
      enabled,
      ...(options.limit !== undefined
        ? { remainingLimit: Math.max(options.limit - scheduledCount, 0) }
        : {}),
    };
  }

  /**
   * Archives the definitions of `scope` its code no longer shows. A job still registered, now without
   * `meta.visibility`, is only hidden: its rule was just written and stays. A job no longer registered at all is
   * removed from the backend too.
   */
  public async onScopeReady(
    scope: string,
    activeJobNames: readonly string[],
    context?: ScheduleSetupContext,
  ): Promise<void> {
    await this.ensureReady();
    const visible = new Set(activeJobNames);
    const registered = new Set(
      this.options.registeredNames?.(scope) ?? activeJobNames,
    );
    const rows = await this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['id', 'jobName'])
      .where('appName', '=', this.appName)
      .where('scope', '=', scope)
      .where('sourceType', '=', 'code')
      .where('lifecycleState', '=', 'active')
      .execute<Pick<DefinitionRow, 'id' | 'jobName'>>();
    const gone = rows.filter((row) => !visible.has(String(row.jobName)));
    const hidden = gone.filter((row) => registered.has(String(row.jobName)));
    const removed = gone.filter((row) => !registered.has(String(row.jobName)));
    await this.archive(
      hidden.map((row) => row.id),
      'definition_hidden',
    );
    await this.archive(
      removed.map((row) => row.id),
      'definition_removed',
    );
    if (gone.length)
      this.options.logger?.info(
        {
          scope,
          hidden: hidden.map((row) => row.jobName),
          removed: removed.map((row) => row.jobName),
        },
        'Archived schedules their code no longer shows',
      );
    if (
      context &&
      scope === SCHEDULER_SCOPE &&
      this.options.autoPrune?.() !== false
    ) {
      try {
        await this.removeLegacyRules(context);
      } catch (error) {
        this.options.logger?.warn(
          { error, scope },
          'Could not clean up legacy Scheduler rules. Cleanup will retry on the next startup.',
        );
      }
    }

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

  private async removeLegacyRules(
    context: ScheduleSetupContext,
  ): Promise<void> {
    const names = new Set<string>();
    const pageSize = 100;
    // Removing a scheduler shifts the indexes of later pages on both backends.
    for (let start = 0; ; start += pageSize) {
      const page = await context.listRules(start, start + pageSize - 1);
      const candidates: string[] = [];
      for (const { jobName, payload } of page) {
        if (context.hasHandler(jobName)) continue;
        if (/^[0-9a-f]{64}$/.test(jobName) && hasLegacyPayload(payload))
          names.add(jobName);
        else candidates.push(jobName);
      }
      if (candidates.length) {
        // Migrated definitions can now belong to a different scope.
        const rows = await this.db()
          .query()
          .selectFrom<DefinitionRow>(DEFINITIONS)
          .select(['id', 'jobName'])
          .where('appName', '=', this.appName)
          .where('id', 'in', candidates)
          .execute<Pick<DefinitionRow, 'id' | 'jobName'>>();
        for (const row of rows)
          if (row.id !== row.jobName && candidates.includes(row.id))
            names.add(row.id);
      }
      if (page.length < pageSize) break;
    }
    const removed: string[] = [];
    for (const name of names)
      if (await context.removeRule(name)) removed.push(name);
    if (removed.length)
      this.options.logger?.info(
        { scope: SCHEDULER_SCOPE, removed },
        'Removed legacy Scheduler rules',
      );
  }

  /**
   * Archives every active definition no loaded plugin shows, after a full start. Those no plugin registers at all are
   * returned with their backend, so their rules can be removed; those registered without `meta.visibility` keep theirs.
   */
  public async archiveUnregistered(
    registered: readonly RegisteredScheduleDescriptor[],
  ): Promise<OrphanSchedule[]> {
    await this.ensureReady();
    const all = new Set(
      registered.map(({ scope, job }) => key(scope, job.name)),
    );
    const visible = new Set(
      registered
        .filter(
          ({ job }) => (job.meta?.visibility ?? 'internal') !== 'internal',
        )
        .map(({ scope, job }) => key(scope, job.name)),
    );
    const rows = await this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['id', 'scope', 'jobName', 'backendName'])
      .where('appName', '=', this.appName)
      .where('sourceType', '=', 'code')
      .where('lifecycleState', '=', 'active')
      .execute<
        Pick<DefinitionRow, 'id' | 'scope' | 'jobName' | 'backendName'>
      >();
    const keyOf = (row: Pick<DefinitionRow, 'scope' | 'jobName'>) =>
      key(String(row.scope), String(row.jobName));
    const orphans = rows.filter((row) => !all.has(keyOf(row)));
    const hidden = rows.filter(
      (row) => all.has(keyOf(row)) && !visible.has(keyOf(row)),
    );
    await this.archive(
      hidden.map((row) => row.id),
      'definition_hidden',
    );
    await this.archive(
      orphans.map((row) => row.id),
      'plugin_removed',
    );
    return orphans.map((row) => ({
      scope: String(row.scope),
      jobName: String(row.jobName),
      backendName: String(row.backendName ?? 'memory'),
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
    // A visible schedule the control plane has no definition for cannot be checked, so it does not run: the executor
    // reports the error, and the next registration writes the definition.
    if (!registration)
      throw new Error(
        `Schedule ${input.scope}/${input.jobName} has no active definition in the Scheduler.`,
      );
    const occurrenceId = occurrenceIdOf(registration.id, input.jobId);
    // A retry of a firing this process ran (attempts > 1 reuse the job id): wait until the attempt before it has been
    // recorded and its lease released, so the retry neither meets its own lease nor is overwritten by it.
    const previous = this.leases.get(occurrenceId);
    if (previous) await previous.settled;
    // A schedule an administrator paused does not fire on its own, even while a rule its switch could not remove is
    // still in the backend; running it by hand stays possible.
    const scheduled = input.trigger === 'scheduled';
    const token = randomUUID();
    if (input.overlap === 'allow') {
      if (scheduled && !(await this.enabled(registration.id)))
        return this.skipPaused(occurrenceId);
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
      scheduled,
    );
    if (acquired === PAUSED) return this.skipPaused(occurrenceId);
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

  private skipPaused(occurrenceId: string): 'skip' {
    this.skipReasons.set(occurrenceId, PAUSED);
    return 'skip';
  }

  private async enabled(scheduleId: string): Promise<boolean> {
    const row = await this.db()
      .query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['enabled'])
      .where('id', '=', scheduleId)
      .executeTakeFirst<DefinitionRow>();
    return Boolean(Number(row?.enabled ?? true));
  }

  /**
   * Takes the definition's lease with one conditional update on its primary key. When another firing holds it, the
   * lease is taken over only once it expired, and the firing that held it is marked `interrupted`, in one transaction
   * that locks the definition before the occurrence, as every other lease write does. A scheduled firing takes it
   * only while the schedule is switched on, and answers {@link PAUSED} otherwise.
   */
  private async acquire(
    scheduleId: string,
    occurrenceId: string,
    token: string,
    ownToken: string | undefined,
    scheduled: boolean,
  ): Promise<boolean | typeof PAUSED> {
    const now = this.now();
    const lease = {
      activeLeaseToken: token,
      activeOccurrenceId: occurrenceId,
      leaseExpiresAt: new Date(now.getTime() + this.leaseTtlMs),
    };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      let free = this.db()
        .query()
        .updateTable(DEFINITIONS)
        .set(lease)
        .where('id', '=', scheduleId)
        .where('appName', '=', this.appName)
        .where('activeLeaseToken', 'is', null);
      if (scheduled) free = free.where('enabled', '=', true);
      if (updated(await free.execute())) return true;
      const held = await this.db()
        .query()
        .selectFrom<DefinitionRow>(DEFINITIONS)
        .select([
          'activeLeaseToken',
          'activeOccurrenceId',
          'leaseExpiresAt',
          'enabled',
        ])
        .where('id', '=', scheduleId)
        .executeTakeFirst<DefinitionRow>();
      if (!held)
        throw new Error(`Schedule ${scheduleId} has no definition any more.`);
      if (scheduled && !Number(held.enabled)) return PAUSED;
      // Released between the two statements: try again.
      if (!held.activeLeaseToken) continue;
      const expiresAt = dateOf(held.leaseExpiresAt);
      const own = ownToken !== undefined && held.activeLeaseToken === ownToken;
      if (!own && expiresAt && expiresAt.getTime() > now.getTime())
        return false;
      const takenOver = await this.db().transaction(async (connection) => {
        let takeover = connection.query
          .updateTable(DEFINITIONS)
          .set(lease)
          .where('id', '=', scheduleId)
          .where('activeLeaseToken', '=', held.activeLeaseToken!);
        if (!own) takeover = takeover.where('leaseExpiresAt', '<=', now);
        if (scheduled) takeover = takeover.where('enabled', '=', true);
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
              targetReceipt: null,
            })
            .where('id', '=', held.activeOccurrenceId)
            .where('status', 'in', ['running', 'pending'])
            .where('leaseToken', '=', held.activeLeaseToken!)
            .execute();
        return true;
      });
      if (takenOver && !own)
        this.options.logger?.warn(
          { scheduleId, previousOccurrenceId: held.activeOccurrenceId },
          'Took over a schedule whose running firing stopped renewing its lease',
        );
      if (takenOver) return true;
      // Renewed, released or paused while we looked: read it again.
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
    let start!: (recorded: boolean) => void;
    const started = new Promise<boolean>((resolve) => {
      start = resolve;
    });
    return {
      occurrenceId,
      scheduleId,
      token,
      overlap,
      stopped: false,
      started,
      start,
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
      case 'ScheduleStart': {
        let recorded = false;
        try {
          recorded = await this.recordStart(
            registration,
            occurrenceId,
            event,
            lease,
          );
        } finally {
          lease?.start(recorded);
        }
        return;
      }
      case 'ScheduleSkipped':
        return this.recordSkipped(registration, occurrenceId, event);
      case 'ScheduleEnd':
      case 'ScheduleError':
        // The timer stops first, so a failed write below can never keep the schedule leased.
        if (lease) {
          this.stopLease(lease);
          lease.start(false);
        }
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

  /**
   * Resolves once the start of a firing running in this process has been recorded: `true` when it was, `false` when
   * its lease was lost first or the write failed. A job that starts external work waits for it, so a result reported
   * back finds its run; a firing without a lease here (not shown by the Scheduler) answers `true` at once.
   */
  public async whenStarted(
    scope: string,
    jobName: string,
    jobId: string,
  ): Promise<boolean> {
    const registration = this.registrations.get(key(scope, jobName));
    const lease = registration
      ? this.leases.get(occurrenceIdOf(registration.id, jobId))
      : undefined;
    return lease ? lease.started : true;
  }

  /**
   * Records a firing's start, and answers whether it was. A firing holding the definition's lease writes it in one
   * transaction that first renews that lease conditionally on its token: once another instance took the schedule
   * over, the update matches nothing and nothing is written, and while the transaction runs the definition row stays
   * locked against a takeover. Any other firing locks the definition first too, with a plain write, so its run is
   * counted exactly once however many firings start at the same time.
   */
  private async recordStart(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    lease: Lease | undefined,
  ): Promise<boolean> {
    const now = this.now();
    const fenced = lease?.overlap === 'skip';
    const written = await this.db().transaction(async (connection) => {
      let lock = connection.query
        .updateTable(DEFINITIONS)
        .set(
          fenced
            ? { leaseExpiresAt: new Date(now.getTime() + this.leaseTtlMs) }
            : { updatedAt: now },
        )
        .where('id', '=', registration.id);
      if (fenced)
        lock = lock
          .where('activeLeaseToken', '=', lease.token)
          .where('activeOccurrenceId', '=', occurrenceId);
      if (!updated(await lock.execute())) return false;
      return this.writeStart(
        connection.query,
        registration,
        occurrenceId,
        event,
        lease,
        now,
      );
    });
    if (!written) {
      if (fenced) {
        this.stopLease(lease);
        this.options.logger?.warn(
          { scheduleId: registration.id, occurrenceId },
          'A firing lost its schedule lease before it was recorded',
        );
      }
      return false;
    }
    if (lease && !fenced) this.startHeartbeat(lease);
    await this.advanceNextRun(registration.id, event.nextRunAt);
    return true;
  }

  /**
   * Writes a firing's start inside the transaction that locked its definition, and counts it at its first start.
   * Answers whether it was written.
   */
  private async writeStart(
    query: Query,
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    lease: Lease | undefined,
    now: Date,
  ): Promise<boolean> {
    const attempt = event.attempt ?? 1;
    const leaseColumns = {
      leaseToken: lease?.token ?? null,
      leaseExpiresAt:
        lease?.overlap === 'allow'
          ? new Date(now.getTime() + this.leaseTtlMs)
          : null,
    };
    const existing = await query
      .selectFrom<OccurrenceRow>(OCCURRENCES)
      .select(['id', 'status', 'executionCount'])
      .where('id', '=', occurrenceId)
      .executeTakeFirst<OccurrenceRow>();
    let first: boolean;
    if (!existing) {
      await query
        .insertInto(OCCURRENCES)
        .values({
          id: occurrenceId,
          scheduleId: registration.id,
          definitionHash: registration.definitionHash,
          status: 'running',
          reason: null,
          targetType: JOB_TARGET,
          resultSummary: null,
          executionCount: 1,
          attempt,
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
        })
        .execute();
      first = true;
    } else {
      // A manual run waiting for a worker, a retried attempt, or a firing taken over: it starts (again) here. Without
      // the definition's lease, a run is reopened only by a later attempt than the one it recorded, whichever instance
      // ran that one, or once its own lease has run out; never by an earlier attempt that comes back late.
      const executionCount = Number(existing.executionCount ?? 0);
      let reopen = query
        .updateTable(OCCURRENCES)
        .set({
          status: 'running',
          reason: null,
          resultSummary: null,
          targetReceipt: null,
          targetReferenceType: null,
          targetReferenceId: null,
          acceptedAt: null,
          finishedAt: null,
          durationMs: null,
          executionCount: executionCount + 1,
          attempt,
          lastStartedAt: event.runAt,
          ...(existing.status === 'pending' ? { startedAt: event.runAt } : {}),
          updatedAt: now,
          ...leaseColumns,
        })
        .where('id', '=', occurrenceId)
        .where('executionCount', '=', executionCount);
      if (lease?.overlap !== 'skip')
        reopen = reopen.where((eb) =>
          eb.or([
            eb('status', '=', 'pending'),
            eb('attempt', 'is', null),
            eb('attempt', '<', attempt),
            eb.and([
              eb('status', '=', 'running'),
              eb('leaseExpiresAt', '<=', now),
            ]),
          ]),
        );
      if (!updated(await reopen.execute())) {
        this.options.logger?.warn(
          { scheduleId: registration.id, occurrenceId, attempt },
          'Did not reopen a run another firing already recorded',
        );
        return false;
      }
      first = executionCount === 0;
    }
    if (first)
      await this.countRun(
        query,
        registration.id,
        occurrenceId,
        event.runAt,
        event.trigger,
      );
    return true;
  }

  /**
   * Counts a firing once, on its definition: every run in `runCount`, scheduled ones in `scheduledCount` too. The
   * query builder has no arithmetic, so the count is read and written back; the caller's transaction has already
   * locked the definition row with a write, so no other firing can change it in between and no run is lost. The
   * latest run only moves forward in time.
   */
  private async countRun(
    query: Query,
    scheduleId: string,
    occurrenceId: string,
    runAt: Date,
    trigger: ScheduleTriggerKind,
  ): Promise<void> {
    const row = await query
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select(['runCount', 'scheduledCount', 'lastRunAt'])
      .where('id', '=', scheduleId)
      .executeTakeFirst<DefinitionRow>();
    if (!row) return;
    const last = dateOf(row.lastRunAt);
    const latest = !last || last.getTime() <= runAt.getTime();
    await query
      .updateTable(DEFINITIONS)
      .set({
        runCount: Number(row.runCount ?? 0) + 1,
        ...(trigger === 'scheduled'
          ? { scheduledCount: Number(row.scheduledCount ?? 0) + 1 }
          : {}),
        ...(latest ? { lastRunAt: runAt, lastOccurrenceId: occurrenceId } : {}),
        updatedAt: this.now(),
      })
      .where('id', '=', scheduleId)
      .execute();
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
    const paused = this.skipReasons.get(occurrenceId);
    this.skipReasons.delete(occurrenceId);
    const values = {
      status: 'skipped',
      reason: paused ?? event.reason ?? 'overlap',
      finishedAt: now,
      durationMs: event.durationMs ?? 0,
      updatedAt: now,
    };
    // A manual run that met a running firing; any other existing row belongs to the firing that is running.
    const pending = await this.db()
      .query()
      .updateTable(OCCURRENCES)
      .set(values)
      .where('id', '=', occurrenceId)
      .where('status', '=', 'pending')
      .execute();
    if (!updated(pending))
      await this.insertOnce({
        id: occurrenceId,
        scheduleId: registration.id,
        definitionHash: registration.definitionHash,
        resultSummary: null,
        targetType: JOB_TARGET,
        executionCount: 0,
        attempt: event.attempt ?? 1,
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
    await this.advanceNextRun(registration.id, event.nextRunAt);
  }

  private async recordFinish(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    lease: Lease | undefined,
  ): Promise<void> {
    const now = this.now();
    const outcome =
      event.name === 'ScheduleEnd' ? outcomeOf(event.result) : undefined;
    const status: OccurrenceStatus = outcome
      ? outcome.status
      : event.name === 'ScheduleEnd'
        ? 'succeeded'
        : event.reason === 'interrupted'
          ? 'interrupted'
          : 'failed';
    const reason =
      event.name === 'ScheduleEnd'
        ? redactReason(outcome?.reason)
        : event.reason === 'execute-failed' || event.reason === undefined
          ? redactReason(event.error?.message || 'execute-failed')
          : redactReason(event.reason);
    const reference =
      status === 'waiting' ? referenceOf(outcome?.reference) : undefined;
    const values = {
      status,
      reason,
      resultSummary: redactSummary(event.result),
      durationMs: event.durationMs ?? null,
      finishedAt: status === 'waiting' ? null : now,
      leaseExpiresAt: null,
      updatedAt: now,
      // The reference is written with the outcome, under the lease that guards it: a report is accepted only for it.
      ...(status === 'waiting'
        ? {
            targetReferenceType: reference?.type ?? null,
            targetReferenceId: reference?.id ?? null,
            acceptedAt: now,
          }
        : {}),
      // Reports kept while the run was running are of no use once it ends, or waits for no reference: only a run
      // waiting for a reference keeps them, until the one for that reference is applied.
      ...(reference ? {} : { targetReceipt: null }),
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
        if (!updated(finished)) return 'missing' as const;
        if (reference)
          await this.applyEarlyReport(
            connection.query,
            occurrenceId,
            reference,
          );
        return 'written' as const;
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
          reference,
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
      if (!updated(finished))
        await this.recordWithoutStart(
          registration,
          occurrenceId,
          event,
          values,
          reference,
        );
      else if (reference)
        await this.applyEarlyReport(this.db().query(), occurrenceId, reference);
    } else {
      // No lease: the control plane could not be reached before the firing (`onBeforeRun` failed), so its start was
      // never recorded. The outcome is still written.
      await this.recordWithoutStart(
        registration,
        occurrenceId,
        event,
        values,
        reference,
      );
    }
    await this.advanceNextRun(registration.id, event.nextRunAt);
  }

  /**
   * Records a terminal outcome whose start is missing: a new row, a manual run still pending, or a run recorded
   * without a lease. A row another firing holds or already closed is left alone.
   */
  private async recordWithoutStart(
    registration: Registration,
    occurrenceId: string,
    event: ScheduleEvent,
    values: Record<string, unknown>,
    reference: ScheduleReference | undefined,
  ): Promise<void> {
    const open = await this.db()
      .query()
      .updateTable(OCCURRENCES)
      .set({ ...values, leaseToken: null })
      .where('id', '=', occurrenceId)
      .where((eb) =>
        eb.or([
          eb('status', '=', 'pending'),
          eb.and([eb('status', '=', 'running'), eb('leaseToken', 'is', null)]),
        ]),
      )
      .execute();
    if (updated(open)) {
      if (reference)
        await this.applyEarlyReport(this.db().query(), occurrenceId, reference);
      return;
    }
    const now = this.now();
    const inserted = await this.db().transaction(async (connection) => {
      // Locks the definition before the run is written, as a start does, so the run is created and counted once.
      await connection.query
        .updateTable(DEFINITIONS)
        .set({ updatedAt: now })
        .where('id', '=', registration.id)
        .execute();
      const existing = await connection.query
        .selectFrom(OCCURRENCES)
        .select('id')
        .where('id', '=', occurrenceId)
        .executeTakeFirst();
      if (existing) return false;
      await connection.query
        .insertInto(OCCURRENCES)
        .values({
          id: occurrenceId,
          scheduleId: registration.id,
          definitionHash: registration.definitionHash,
          targetType: JOB_TARGET,
          executionCount: 1,
          attempt: event.attempt ?? 1,
          scheduledAt: event.scheduledAt,
          startedAt: event.runAt,
          lastStartedAt: event.runAt,
          createdAt: now,
          triggerType: event.trigger,
          triggeredByUserId: null,
          leaseToken: null,
          ...values,
        })
        .execute();
      await this.countRun(
        connection.query,
        registration.id,
        occurrenceId,
        event.runAt,
        event.trigger,
      );
      return true;
    });
    if (!inserted)
      this.options.logger?.warn(
        { scheduleId: registration.id, occurrenceId, status: values.status },
        'Discarded the outcome of a firing whose run was already closed',
      );
  }

  /**
   * Records the late result of a firing that ended `waiting`, as the deprecated targets report it. A result is
   * accepted only for the reference the run recorded with its outcome, so a target the run started before another
   * instance took it over cannot close the run the new target belongs to. A result reported while the run is still
   * running is kept on it and applied once it records that reference; one reported twice or for a run already closed
   * is ignored.
   */
  public async completeWaiting(
    scope: string,
    jobNames: readonly string[],
    jobId: string,
    reference: ScheduleReference,
    completion: ScheduleCompletion,
  ): Promise<boolean> {
    const ids: string[] = [];
    for (const jobName of jobNames) {
      const registration = await this.registration(scope, jobName);
      if (registration) ids.push(occurrenceIdOf(registration.id, jobId));
    }
    if (!ids.length) return false;
    // Redacted and bounded before anything is written, whether it closes the run or is kept on it for later.
    const stored = storedCompletion(completion);
    const query = this.db().query();
    if (await this.closeWaiting(query, ids, reference, stored)) return true;
    for (const id of ids)
      if (await this.keepEarlyReport(id, reference, stored)) return true;
    // The run may have been recorded `waiting` between the two: try once more.
    return this.closeWaiting(query, ids, reference, stored);
  }

  private async closeWaiting(
    query: Query,
    ids: readonly string[],
    reference: ScheduleReference,
    completion: StoredCompletion,
  ): Promise<boolean> {
    const now = this.now();
    const result = await query
      .updateTable(OCCURRENCES)
      .set({
        status: completion.status,
        reason: completion.reason,
        ...(completion.resultSummary !== undefined
          ? { resultSummary: completion.resultSummary }
          : {}),
        targetReceipt: null,
        finishedAt: now,
        updatedAt: now,
      })
      .where('id', 'in', [...ids])
      .where('status', '=', 'waiting')
      .where('targetReferenceType', '=', reference.type)
      .where('targetReferenceId', '=', reference.id)
      .execute();
    return updated(result);
  }

  /**
   * Keeps a report on a run that is still running, in a transaction that locks the run first, so reports made at the
   * same time are all kept and the outcome written meanwhile either sees this one or makes it fail here.
   */
  private keepEarlyReport(
    occurrenceId: string,
    reference: ScheduleReference,
    completion: StoredCompletion,
  ): Promise<boolean> {
    return this.db().transaction(async (connection) => {
      const locked = await connection.query
        .updateTable(OCCURRENCES)
        .set({ updatedAt: this.now() })
        .where('id', '=', occurrenceId)
        .where('status', '=', 'running')
        .execute();
      if (!updated(locked)) return false;
      const row = await connection.query
        .selectFrom<OccurrenceRow>(OCCURRENCES)
        .select(['targetReceipt'])
        .where('id', '=', occurrenceId)
        .executeTakeFirst<OccurrenceRow>();
      const reports: EarlyReport[] = [
        ...earlyReportsOf(row?.targetReceipt).filter(
          (report) => !sameReference(report.reference, reference),
        ),
        { reference, completion },
      ];
      await connection.query
        .updateTable(OCCURRENCES)
        .set({ targetReceipt: boundedReports(reports) })
        .where('id', '=', occurrenceId)
        .execute();
      return true;
    });
  }

  /** Applies a report kept while the run was running, once the run has recorded the reference it waits for. */
  private async applyEarlyReport(
    query: Query,
    occurrenceId: string,
    reference: ScheduleReference,
  ): Promise<void> {
    const row = await query
      .selectFrom<OccurrenceRow>(OCCURRENCES)
      .select(['targetReceipt'])
      .where('id', '=', occurrenceId)
      .executeTakeFirst<OccurrenceRow>();
    const report = earlyReportsOf(row?.targetReceipt).find((item) =>
      sameReference(item.reference, reference),
    );
    if (report)
      await this.closeWaiting(
        query,
        [occurrenceId],
        reference,
        report.completion,
      );
    // Reports for other references can never apply to this run any more.
    else if (row?.targetReceipt)
      await query
        .updateTable(OCCURRENCES)
        .set({ targetReceipt: null })
        .where('id', '=', occurrenceId)
        .where('status', '=', 'waiting')
        .execute();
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
   * Closes a `running` firing whose lease is lost as `interrupted`, and answers the run's status afterwards. Every
   * condition is checked again where it is written, in the order a takeover locks rows (definition, then
   * occurrence): a lease renewed or a run finished since `occurrence` was read is left as it is, and its current
   * status is answered (`running` while it is alive).
   */
  public async closeExpired(
    occurrence: OccurrenceRow & DefinitionLease,
  ): Promise<ExpiredClose> {
    if (occurrence.status !== 'running')
      return { status: occurrence.status, closed: false };
    const now = this.now();
    if (!leaseLost(occurrence, leaseOf(occurrence), now))
      return { status: 'running', closed: false };
    const token = occurrence.leaseToken ?? null;
    const ownExpiry = dateOf(occurrence.leaseExpiresAt) !== undefined;
    const holdsDefinition =
      !ownExpiry && occurrence.definitionOverlap !== 'allow' && token !== null;
    return this.db().transaction(async (connection): Promise<ExpiredClose> => {
      if (holdsDefinition) {
        // The run holds the definition's lease: release it only while it still names this run and has expired.
        const released = await connection.query
          .updateTable(DEFINITIONS)
          .set({
            activeLeaseToken: null,
            activeOccurrenceId: null,
            leaseExpiresAt: null,
          })
          .where('id', '=', occurrence.scheduleId)
          .where('activeLeaseToken', '=', token)
          .where('leaseExpiresAt', '<=', now)
          .execute();
        if (!updated(released)) {
          const held = await connection.query
            .selectFrom<DefinitionRow>(DEFINITIONS)
            .select(['activeLeaseToken'])
            .where('id', '=', occurrence.scheduleId)
            .executeTakeFirst<DefinitionRow>();
          // Renewed since it was read: the run is alive.
          if (held?.activeLeaseToken === token)
            return { status: 'running', closed: false };
        }
      }
      let close = connection.query
        .updateTable(OCCURRENCES)
        .set({
          status: 'interrupted',
          reason: 'lease-expired',
          finishedAt: now,
          leaseExpiresAt: null,
          updatedAt: now,
          targetReceipt: null,
        })
        .where('id', '=', occurrence.id)
        .where('status', '=', 'running');
      close =
        token === null
          ? close.where('leaseToken', 'is', null)
          : close.where('leaseToken', '=', token);
      if (ownExpiry) close = close.where('leaseExpiresAt', '<=', now);
      if (updated(await close.execute()))
        return { status: 'interrupted', closed: true };
      const current = await connection.query
        .selectFrom<OccurrenceRow>(OCCURRENCES)
        .select(['status'])
        .where('id', '=', occurrence.id)
        .executeTakeFirst<OccurrenceRow>();
      return { status: current?.status ?? 'interrupted', closed: false };
    });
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
    await this.ensureReady();
    const row = await this.findDefinition(scope, jobName);
    if (!row || row.lifecycleState !== 'active') return undefined;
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

  /**
   * Inserts an occurrence and reports whether this call created it. A primary key conflict surfaces differently on
   * every dialect, so a failed insert is resolved by looking for the row it collided with.
   */
  private async insertOnce(row: Row): Promise<boolean> {
    try {
      await this.db().query().insertInto(OCCURRENCES).values(row).execute();
      return true;
    } catch (error) {
      const existing = await this.db()
        .query()
        .selectFrom(OCCURRENCES)
        .select('id')
        .where('id', '=', String(row.id))
        .executeTakeFirst();
      if (existing) return false;
      throw error;
    }
  }
}
