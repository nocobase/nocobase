import type { AppConfigAccessor } from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';
import type {
  JobsLogger,
  ManagedJobExecutorService,
  ScheduleExecutor,
} from '@nocobase/jobs';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import {
  RETRYABLE_STATUSES,
  SCHEDULER_ERROR_REASONS,
  type OccurrenceView,
  type ScheduleDetailView,
  type ScheduleListMeta,
  type ScheduleRunReceipt,
  type SchedulerConfigChange,
  type SchedulerConfigUpdate,
  type ScheduleView,
  type ScheduleVisibility,
  type SchedulerBackendReadiness,
  type SchedulerJobsView,
} from '../shared/types.js';
import { readSettingsView, updateSchedulerSettings } from './config.js';
import type { SchedulerGovernor } from './governor.js';
import type { SchedulerJobsDescription } from './jobs-info.js';
import {
  OccurrenceNotFoundError,
  dateOf,
  isoOf,
  jsonOf,
  leaseOf,
  numberOf,
  occurrenceView,
  type DefinitionRow,
  type OccurrenceQuery,
  type ScheduleStore,
} from './store.js';
import { upcomingRuns } from './upcoming.js';

/** Translates a stored label: `{ key, ns }` through the request's language, falling back to `defaultValue`. */
export type LabelTranslator = (
  label: { readonly key: string; readonly ns: string },
  defaultValue: string,
) => string;

const SCHEDULER = 'scheduler';
/** How many upcoming firings a Schedule's detail lists. */
const UPCOMING_RUNS = 3;

const error = (
  status:
    | 'PERMISSION_DENIED'
    | 'ABORTED'
    | 'FAILED_PRECONDITION'
    | 'UNAVAILABLE'
    | 'NOT_FOUND',
  reason: string,
  message: string,
) => new ApiError({ status, reason, domain: SCHEDULER, message });

export interface SchedulerAdministrationOptions {
  readonly store: ScheduleStore;
  readonly governor: SchedulerGovernor;
  readonly jobs: () => ManagedJobExecutorService | undefined;
  readonly config: AppConfigAccessor;
  readonly describeJobs: () => SchedulerJobsDescription;
  readonly now?: () => Date;
  readonly logger?: JobsLogger;
  /** The Scheduler's own scope, whose executor {@link SchedulerAdministration.probeBackend} asks. */
  readonly scope?: string;
}

/** How long the jobs backend has to answer a readiness check before it counts as unreachable. */
export const BACKEND_PROBE_TIMEOUT_MS = 3_000;

function withinProbeTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('The jobs backend did not answer in time.')),
      BACKEND_PROBE_TIMEOUT_MS,
    );
    timer.unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** What the Scheduler's HTTP routes read and change. Internal to this package; reached through its token. */
export class SchedulerAdministration {
  private readonly now: () => Date;

  public constructor(private readonly options: SchedulerAdministrationOptions) {
    this.now = options.now ?? (() => new Date());
  }

  private get store(): ScheduleStore {
    return this.options.store;
  }

  public async list(
    query: { page: number; pageSize: number; visibility?: ScheduleVisibility },
    translate: LabelTranslator,
    canManage: boolean,
  ): Promise<{ data: ScheduleView[]; meta: ScheduleListMeta }> {
    const [rows, total, counts, jobs] = await Promise.all([
      this.store.definitions({
        ...(query.visibility ? { visibility: query.visibility } : {}),
        offset: (query.page - 1) * query.pageSize,
        limit: query.pageSize,
      }),
      this.store.countDefinitions(query.visibility),
      this.store.counts(),
      this.jobsView(canManage),
    ]);
    return {
      data: await this.views(rows, translate),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        counts,
        canManage,
        jobs,
      },
    };
  }

  public async detail(
    id: string,
    translate: LabelTranslator,
  ): Promise<ScheduleDetailView> {
    const row = await this.store.requireDefinition(id);
    const [view] = await this.views([row], translate);
    const from = isoOf(row.fromDate);
    const to = isoOf(row.toDate);
    const limit = numberOf(row.runLimit);
    return {
      ...view,
      upcomingRuns:
        view.scheduleStatus === 'active'
          ? upcomingRuns(
              {
                ...(view.cron ? { cron: view.cron } : {}),
                ...(view.everyMs ? { everyMs: view.everyMs } : {}),
                timezone: view.timezone,
                ...(from ? { from } : {}),
                ...(to ? { to } : {}),
                ...(limit !== undefined ? { limit } : {}),
                scheduledCount: Number(row.scheduledCount ?? 0),
                ...(view.nextRunAt ? { nextRunAt: view.nextRunAt } : {}),
              },
              UPCOMING_RUNS,
              this.now(),
            )
          : [],
    };
  }

  /** One page of runs; a cursor past the last row of the page when there may be more. */
  public async occurrences(
    query: OccurrenceQuery,
    translate?: LabelTranslator,
  ): Promise<{
    data: OccurrenceView[];
    next?: { scheduledAt: string; id: string };
  }> {
    if (query.scheduleId !== undefined)
      await this.store.requireDefinition(query.scheduleId);
    const rows = await this.store.occurrences(
      { ...query, limit: query.limit + 1 },
      translate !== undefined,
    );
    const page = rows.slice(0, query.limit);
    const now = this.now();
    const data = page.map((row) => {
      const view = occurrenceView(row, now, leaseOf(row));
      if (!translate) return view;
      const label = labelOf(row.scheduleTitleI18n);
      const fallback =
        row.scheduleTitle || row.scheduleJobName || view.scheduleId;
      return {
        ...view,
        scheduleTitle: label ? translate(label, fallback) : fallback,
      };
    });
    const last = data.at(-1);
    return {
      data,
      ...(rows.length > query.limit && last
        ? { next: { scheduledAt: last.scheduledAt, id: last.id } }
        : {}),
    };
  }

  public async setEnabled(
    id: string,
    enabled: boolean,
    translate: LabelTranslator,
  ): Promise<ScheduleView> {
    const row = await this.store.requireDefinition(id);
    if (!Number(row.pausable))
      throw error(
        'PERMISSION_DENIED',
        SCHEDULER_ERROR_REASONS.operationDisabled,
        'This schedule cannot be switched on or off: its code does not set meta.pausable.',
      );
    this.assertActive(row);
    const executor = this.executor(row);
    const descriptor = enabled
      ? this.options
          .jobs()
          ?.listRegisteredSchedules()
          .find(
            ({ scope, job }) => scope === row.scope && job.name === row.jobName,
          )
      : undefined;
    if (enabled && !descriptor) throw this.unavailable();
    const previous = Boolean(Number(row.enabled));
    const jobName = String(row.jobName);
    // The switch is saved first, because writing the rule asks the governor, which reads it. When the backend then
    // fails, the outcome is settled from the state before the request and the rule the backend actually holds, so the
    // page never shows a switch the backend does not have:
    // - switching on fails: a schedule that was on keeps its rule (a repeated request never removes it) and stays on
    //   only while that rule exists; one that was paused has any rule stored before the failure withdrawn and stays
    //   paused.
    // - switching off fails: when the rule is gone after all, the schedule is paused as asked; when it is still there,
    //   the switch goes back on; when the backend cannot say, it stays paused and the governor refuses its scheduled
    //   firings.
    // A rule the backend took stays, with the switch on, even when its planned firing could not be noted.
    try {
      await this.store.setEnabled(row.id, enabled);
    } catch (cause) {
      throw this.switchFailed(cause, row.id, enabled);
    }
    if (descriptor) {
      let receipt: Awaited<ReturnType<ScheduleExecutor['addJob']>>;
      try {
        receipt = await executor.addJob(descriptor.job);
      } catch (cause) {
        let switchedOn = false;
        if (previous)
          switchedOn = (await this.ruleExists(executor, jobName)) ?? true;
        else
          await executor
            .removeJob(jobName)
            .catch((removeError: unknown) =>
              this.options.logger?.error(
                { error: removeError, scheduleId: row.id },
                'Could not withdraw the rule of a schedule the backend refused to switch on; the governor keeps it from firing',
              ),
            );
        await this.restoreSwitch(row.id, switchedOn);
        throw this.switchFailed(cause, row.id, enabled);
      }
      if (receipt.scheduledAt)
        await this.store
          .setNextRun(row.id, receipt.scheduledAt)
          .catch((planError: unknown) =>
            this.options.logger?.warn(
              { error: planError, scheduleId: row.id },
              'Switched a schedule on but could not note its next firing; its next start notes it',
            ),
          );
    } else {
      try {
        await executor.removeJob(jobName);
      } catch (cause) {
        const exists = await this.ruleExists(executor, jobName);
        if (exists !== false) {
          if (exists) await this.restoreSwitch(row.id, true);
          throw this.switchFailed(cause, row.id, enabled);
        }
        // The backend removed the rule before it failed: the schedule is paused, as asked.
        this.options.logger?.warn(
          { error: cause, scheduleId: row.id },
          'The jobs backend reported a failure after removing a rule; the schedule is paused',
        );
      }
    }
    const [view] = await this.views(
      [await this.store.requireDefinition(id)],
      translate,
    );
    return view;
  }

  /** Whether the backend holds the schedule's rule; `undefined` when it cannot say. */
  private async ruleExists(
    executor: ScheduleExecutor,
    jobName: string,
  ): Promise<boolean | undefined> {
    try {
      return (await executor.getJob(jobName)) !== undefined;
    } catch (cause) {
      this.options.logger?.warn(
        { error: cause, jobName },
        'Could not read a rule from the jobs backend',
      );
      return undefined;
    }
  }

  private async restoreSwitch(id: string, previous: boolean): Promise<void> {
    await this.store
      .setEnabled(id, previous)
      .catch((restoreError: unknown) =>
        this.options.logger?.error(
          { error: restoreError, scheduleId: id },
          'Could not restore the switch of a schedule the backend refused to change',
        ),
      );
  }

  private switchFailed(
    cause: unknown,
    scheduleId: string,
    enabled: boolean,
  ): ApiError {
    this.options.logger?.error(
      { error: cause, scheduleId, enabled },
      'The jobs backend refused to switch a schedule',
    );
    return error(
      'UNAVAILABLE',
      SCHEDULER_ERROR_REASONS.unavailable,
      'The jobs backend could not be changed; the schedule keeps its previous state.',
    );
  }

  /** Runs a schedule now, recorded as `manual` and without moving its planned firings. */
  public async run(
    id: string,
    userId: string | undefined,
  ): Promise<ScheduleRunReceipt> {
    const row = await this.store.requireDefinition(id);
    this.assertManual(row);
    this.assertActive(row);
    return this.enqueue(row, userId);
  }

  /** Runs a failed or interrupted firing's schedule again, as a new manual run. */
  public async retry(
    occurrenceId: string,
    userId: string | undefined,
  ): Promise<ScheduleRunReceipt> {
    const occurrence = await this.store.occurrence(occurrenceId);
    if (!occurrence) throw new OccurrenceNotFoundError(occurrenceId);
    const row = await this.store.requireDefinition(occurrence.scheduleId);
    this.assertManual(row);
    this.assertActive(row);
    // A firing still marked running whose lease expired is closed first, as the next firing would; one still alive,
    // or finished meanwhile, answers its current status.
    const status =
      occurrence.status === 'running'
        ? (await this.options.governor.closeExpired(occurrence)).status
        : occurrence.status;
    if (!RETRYABLE_STATUSES.includes(status))
      throw error(
        'ABORTED',
        SCHEDULER_ERROR_REASONS.notRetryable,
        `Only a failed or interrupted run can be retried; this one is ${status === 'running' ? 'still running' : status}.`,
      );
    return this.enqueue(await this.store.requireDefinition(row.id), userId);
  }

  private async enqueue(
    row: DefinitionRow,
    userId: string | undefined,
  ): Promise<ScheduleRunReceipt> {
    const executor = this.executor(row);
    if (row.overlap !== 'allow' && this.running(row))
      throw error(
        'ABORTED',
        SCHEDULER_ERROR_REASONS.alreadyRunning,
        'This schedule is running; it does not allow overlapping runs.',
      );
    const manual = await this.options.governor.recordManual(row, userId);
    let receipt: Awaited<ReturnType<ScheduleExecutor['triggerNow']>>;
    try {
      receipt = await executor.triggerNow(String(row.jobName), {
        jobId: manual.jobId,
      });
    } catch (cause) {
      await this.options.governor.discardManual(manual.occurrenceId);
      // The backend's message may name its connection; it goes to the log, not to the browser.
      this.options.logger?.error(
        { error: cause, scheduleId: row.id },
        'The jobs backend refused a manual run',
      );
      throw error(
        'UNAVAILABLE',
        SCHEDULER_ERROR_REASONS.unavailable,
        'The schedule could not be run: the jobs backend is not available.',
      );
    }
    return {
      occurrenceId: manual.occurrenceId,
      scheduleId: row.id,
      enqueuedAt: receipt.enqueuedAt.toISOString(),
    };
  }

  /** Saves the history retention settings to the configuration store. */
  public updateSettings(
    input: SchedulerConfigUpdate,
    actor: string,
  ): Promise<SchedulerConfigChange> {
    return updateSchedulerSettings(this.options.config, input, actor);
  }

  public async jobsView(canManage: boolean): Promise<SchedulerJobsView> {
    const description = this.options.describeJobs();
    const [queues, readiness] = await Promise.all([
      this.readQueues(),
      this.probeBackend(),
    ]);
    return {
      configuration: description.configuration,
      selectedBy: description.selectedBy,
      adapter: description.adapter,
      multiInstance: description.multiInstance,
      ...(description.persistencePath
        ? { persistencePath: description.persistencePath }
        : {}),
      concurrency: description.concurrency,
      attempts: description.attempts,
      ...(description.namespace ? { namespace: description.namespace } : {}),
      ...(description.connection ? { connection: description.connection } : {}),
      queueStatus: queues ? 'reachable' : 'unreachable',
      backendStatus: readiness.status,
      queues: (queues ?? []).map((queue) => ({
        scope: queue.scope,
        backend: queue.backend,
        ...(queue.counts
          ? {
              counts: {
                ...(queue.counts as unknown as Record<string, number>),
              },
            }
          : {}),
      })),
      settings: readSettingsView(this.options.config, canManage),
    };
  }

  /**
   * Asks the backend the Scheduler's schedules run on whether it answers. The Scheduler's own executor is asked for
   * its rules first, which reaches the backend itself; without one in this instance, a job queue on the same
   * configuration whose counts were just read stands for it. A failure or no answer within
   * {@link BACKEND_PROBE_TIMEOUT_MS} is `unreachable`; nothing to ask, such as an empty queue list or only queues on
   * other configurations, is `unverified`, never `reachable`.
   */
  public async probeBackend(): Promise<SchedulerBackendReadiness> {
    const description = this.options.describeJobs();
    const base = {
      configuration: description.configuration,
      adapter: description.adapter,
      multiInstance: description.multiInstance,
    };
    const answer = (
      status: SchedulerBackendReadiness['status'],
      evidence: SchedulerBackendReadiness['evidence'],
    ): SchedulerBackendReadiness => ({
      status,
      evidence,
      ...base,
      checkedAt: this.now().toISOString(),
    });
    const jobs = this.options.jobs();
    if (!jobs) return answer('unreachable', 'none');
    const executor = this.options.scope
      ? jobs.findScheduleExecutor(this.options.scope)
      : undefined;
    if (executor) {
      const answered = await withinProbeTimeout(executor.countJob()).then(
        () => true,
        (cause: unknown) => {
          this.options.logger?.warn(
            { error: cause },
            'The jobs backend of the Scheduler did not answer',
          );
          return false;
        },
      );
      return answer(answered ? 'reachable' : 'unreachable', 'schedule-backend');
    }
    const queues = await this.readQueues();
    if (!queues) return answer('unreachable', 'job-queue');
    const backend = description.configuration ?? 'memory';
    return queues.some((queue) => queue.backend === backend && queue.counts)
      ? answer('reachable', 'job-queue')
      : answer('unverified', 'none');
  }

  /** The job queues of this instance, or `undefined` when they could not be read. */
  private async readQueues(): Promise<
    Awaited<ReturnType<ManagedJobExecutorService['describeQueues']>> | undefined
  > {
    const jobs = this.options.jobs();
    if (!jobs) return undefined;
    try {
      return await withinProbeTimeout(jobs.describeQueues());
    } catch (cause) {
      this.options.logger?.warn(
        { error: cause },
        'Could not read the job queues',
      );
      return undefined;
    }
  }

  private assertManual(row: DefinitionRow): void {
    if (!Number(row.manualTrigger))
      throw error(
        'PERMISSION_DENIED',
        SCHEDULER_ERROR_REASONS.operationDisabled,
        'This schedule cannot be run by hand: its code does not set meta.manualTrigger.',
      );
  }

  private assertActive(row: DefinitionRow): void {
    if (row.lifecycleState !== 'active')
      throw error(
        'FAILED_PRECONDITION',
        SCHEDULER_ERROR_REASONS.inactive,
        'This schedule is no longer registered by its code.',
      );
  }

  private unavailable(): ApiError {
    return error(
      'UNAVAILABLE',
      SCHEDULER_ERROR_REASONS.unavailable,
      'The plugin that registers this schedule is not running in this instance.',
    );
  }

  private executor(row: DefinitionRow): ScheduleExecutor {
    const executor = row.scope
      ? this.options.jobs()?.findScheduleExecutor(row.scope)
      : undefined;
    if (!executor) throw this.unavailable();
    return executor;
  }

  /** Whether a firing holds the schedule's lease now. */
  private running(row: DefinitionRow): boolean {
    const expiresAt = dateOf(row.leaseExpiresAt);
    return Boolean(
      row.activeLeaseToken &&
      expiresAt &&
      expiresAt.getTime() > this.now().getTime(),
    );
  }

  private async views(
    rows: readonly DefinitionRow[],
    translate: LabelTranslator,
  ): Promise<ScheduleView[]> {
    const [lastRuns, succeeded] = await Promise.all([
      this.store.lastRuns(
        rows.flatMap((row) =>
          row.lastOccurrenceId ? [row.lastOccurrenceId] : [],
        ),
      ),
      this.store.succeededCounts(rows.map((row) => row.id)),
    ]);
    const now = this.now();
    return rows.map((row): ScheduleView => {
      const enabled = Boolean(Number(row.enabled));
      const active = row.lifecycleState === 'active';
      const everyMs = numberOf(row.everyMs);
      const jobName = row.jobName ?? row.key;
      const titleLabel = labelOf(row.titleI18n);
      const descriptionLabel = labelOf(row.descriptionI18n);
      const title = titleLabel
        ? translate(titleLabel, row.title || jobName)
        : row.title || jobName;
      const description = descriptionLabel
        ? translate(descriptionLabel, row.description ?? '')
        : (row.description ?? undefined);
      const from = isoOf(row.fromDate);
      const to = isoOf(row.toDate);
      const limit = numberOf(row.runLimit);
      const runCount = Number(row.runCount ?? 0);
      const stored = dateOf(row.nextRunAt);
      const scheduleStatus = !active
        ? 'inactive'
        : enabled
          ? 'active'
          : 'paused';
      const nextRunAt =
        scheduleStatus !== 'active'
          ? undefined
          : stored && stored.getTime() > now.getTime()
            ? stored.toISOString()
            : upcomingRuns(
                {
                  ...(row.cron ? { cron: row.cron } : {}),
                  ...(everyMs ? { everyMs } : {}),
                  timezone: row.timezone,
                  ...(from ? { from } : {}),
                  ...(to ? { to } : {}),
                  ...(limit !== undefined ? { limit } : {}),
                  scheduledCount: Number(row.scheduledCount ?? 0),
                  ...(stored ? { nextRunAt: stored.toISOString() } : {}),
                },
                1,
                now,
              )[0];
      const lastRunAt = isoOf(row.lastRunAt);
      const lastRun = row.lastOccurrenceId
        ? lastRuns.get(row.lastOccurrenceId)
        : undefined;
      return {
        id: row.id,
        sourceType: row.sourceType === 'managed' ? 'managed' : 'code',
        scope: row.scope ?? '',
        jobName,
        backendName: row.backendName ?? 'memory',
        visibility: row.visibility === 'system' ? 'system' : 'business',
        title,
        ...(description ? { description } : {}),
        ...(row.cron ? { cron: row.cron } : {}),
        ...(everyMs ? { everyMs } : {}),
        timezone: row.timezone,
        overlap: row.overlap === 'allow' ? 'allow' : 'skip',
        pausable: Boolean(Number(row.pausable)),
        manualTrigger: Boolean(Number(row.manualTrigger)),
        enabled,
        lifecycleState: active ? 'active' : 'inactive',
        ...(row.inactiveReason ? { inactiveReason: row.inactiveReason } : {}),
        scheduleStatus,
        running: this.running(row),
        runCount,
        succeededCount: succeeded.get(row.id) ?? 0,
        ...(nextRunAt ? { nextRunAt } : {}),
        ...(lastRunAt ? { lastRunAt } : {}),
        ...(lastRun ? { lastRun } : {}),
      };
    });
  }
}

function labelOf(
  value: string | null | undefined,
): { key: string; ns: string } | undefined {
  const parsed = jsonOf(value);
  return parsed &&
    typeof parsed.key === 'string' &&
    typeof parsed.ns === 'string'
    ? { key: parsed.key, ns: parsed.ns }
    : undefined;
}

/** The administration service the routes resolve. */
export const schedulerAdministrationToken: ServiceToken<SchedulerAdministration> =
  createServiceToken<SchedulerAdministration>(
    '@nocobase/app-plugin-scheduler/administration',
  );
