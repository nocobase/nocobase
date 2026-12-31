/**
 * The Scheduler's former service, kept so that applications and plugins written for it still start. Nothing here runs
 * until something calls it. New code registers schedules with `@nocobase/jobs` instead:
 *
 * ```ts
 * const executor = container
 *   .resolve(jobExecutorServiceToken)
 *   .getScheduleExecutor('@acme/orders');
 * await executor.addJob({
 *   name: 'daily-report',
 *   options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
 *   payload: {},
 *   meta: { visibility: 'business', title: 'Daily report' },
 *   execute: async () => ({ sent: await reports.send() }),
 * });
 * await executor.setup();
 * ```
 *
 * @packageDocumentation
 */
import type { JobsLogger, ScheduleJob } from '@nocobase/jobs';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import { CronExpressionParser } from 'cron-parser';

import {
  SCHEDULE_OUTCOME,
  type ScheduleCompletion,
  type ScheduleReference,
} from './governor.js';

export type JsonValue =
  null | boolean | number | string | JsonValue[] | JsonObject;
export type JsonObject = { readonly [key: string]: JsonValue };

/** @deprecated Register the job with `ScheduleExecutor.addJob()` from `@nocobase/jobs`. */
export interface ScheduleDefinition {
  readonly key: string;
  readonly title: string;
  readonly description?: string;
  readonly schedule: {
    readonly cron: string;
    readonly timezone?: string;
    readonly from?: Date;
    readonly to?: Date;
    readonly limit?: number;
  };
  readonly target: { readonly type: string; readonly config: JsonObject };
}

/** @deprecated */
export interface ScheduleExecutionContext {
  readonly scheduleId: string;
  readonly occurrenceId: string;
}

/** @deprecated */
export interface ScheduleTargetReference extends JsonObject {
  readonly type: string;
  readonly id: string;
}

/** @deprecated */
export interface ScheduleExecutionCompletion {
  readonly status: 'succeeded' | 'failed' | 'cancelled' | 'timed_out';
  readonly reason?: string;
  readonly result?: JsonObject;
  readonly finishedAt?: Date;
}

/** @deprecated */
export type ScheduleTargetStartResult =
  | {
      readonly state: 'completed';
      readonly outcome: 'succeeded';
      readonly result?: JsonObject;
    }
  | {
      readonly state: 'accepted';
      readonly reference: ScheduleTargetReference;
      readonly receipt?: JsonObject;
    }
  | { readonly state: 'skipped'; readonly reason: string }
  | { readonly state: 'failed'; readonly reason: string };

/** @deprecated Put the work in the `execute` of a job registered with `ScheduleExecutor.addJob()`. */
export interface ScheduleTargetType<TConfig extends JsonObject = JsonObject> {
  readonly type: string;
  readonly title: string;
  validate(config: unknown): {
    readonly valid: boolean;
    readonly reason?: string;
  };
  start(
    config: TConfig,
    context: ScheduleExecutionContext,
  ): Promise<ScheduleTargetStartResult>;
  describe?: (config: TConfig) => Promise<unknown>;
  inspect?: (reference: ScheduleTargetReference) => Promise<unknown>;
  referenceHref?: (reference: ScheduleTargetReference) => string | undefined;
}

/** @deprecated */
export interface ScheduleTargetHandle {
  readonly type: string;
  /**
   * Records the result of a firing whose target answered `accepted`: the run stays `waiting` until it is reported, and
   * a result reported twice or for a run already closed is ignored.
   */
  reportCompletion(
    occurrenceId: string,
    reference: ScheduleTargetReference,
    completion: ScheduleExecutionCompletion,
  ): Promise<void>;
}

/**
 * @deprecated Use `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta: { visibility: 'business',
 * title } })` from `@nocobase/app-server/jobs`.
 */
export interface SchedulerService {
  /** @deprecated Shut your own `ScheduleExecutor` down in your provider's `shutdown()`. */
  drain(): Promise<void>;
  /** @deprecated Put the work in the `execute` of a job registered with `ScheduleExecutor.addJob()`. */
  registerTarget<TConfig extends JsonObject>(
    target: ScheduleTargetType<TConfig>,
  ): ScheduleTargetHandle;
  /**
   * @deprecated Use `ScheduleExecutor.addJob({ name, options: { cron, tz }, payload, meta: { visibility: 'business',
   * title }, execute })`.
   */
  defineSchedule(definition: ScheduleDefinition): void;
}

/**
 * The former service's token. Resolving it creates nothing else; calling `defineSchedule` runs the schedule on the
 * Scheduler's own executor, under the Scheduler's scope, still switchable from the administration page.
 *
 * @deprecated Use `jobExecutorServiceToken` from `@nocobase/app-server/jobs`.
 */
export const schedulerServiceToken: ServiceToken<SchedulerService> =
  createServiceToken<SchedulerService>(
    '@nocobase/app-plugin-scheduler/service',
  );

const MIGRATION_HINT =
  "Use jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta: { visibility: 'business', title } }) from @nocobase/app-server/jobs instead.";

/**
 * Checks a former definition as `defineSchedule` always did and returns it with its time zone filled in.
 *
 * @deprecated
 */
export function defineSchedule(
  definition: ScheduleDefinition,
): ScheduleDefinition & { readonly schedule: { readonly timezone: string } } {
  if (!definition.key || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(definition.key))
    throw new Error('Schedule key must be a stable identifier.');
  if (!definition.title) throw new Error('Schedule title is required.');
  const cron = definition.schedule?.cron?.trim() ?? '';
  const fields = cron.split(/\s+/);
  if (fields.length !== 5 && fields.length !== 6)
    throw new Error('Schedule cron must contain five or six fields.');
  const timezone = definition.schedule.timezone ?? 'UTC';
  try {
    CronExpressionParser.parse(cron, { tz: timezone });
  } catch {
    throw new Error('Schedule cron or timezone is invalid.');
  }
  if (!definition.target?.type)
    throw new Error('Schedule target type is required.');
  const { limit, from, to } = definition.schedule;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1))
    throw new Error('Schedule limit must be a positive integer.');
  if (from && to && from > to)
    throw new Error('Schedule from must not be after to.');
  return {
    ...definition,
    schedule: { ...definition.schedule, cron, timezone },
  };
}

/** The job name a former key runs under: job names cannot contain `:`. */
export function legacyJobName(key: string): string {
  return key.replaceAll('%', '%25').replaceAll(':', '%3A');
}

export interface LegacySchedulerOptions {
  readonly logger?: JobsLogger;
  /** Adds a job to the Scheduler's executor once the provider has started; before that, start() adds them all. */
  readonly addJob: (job: ScheduleJob) => Promise<unknown> | undefined;
  readonly drain: () => Promise<void>;
  /**
   * Records the late result of a firing, given the job names it may have run under and the reference its target
   * answered with; a result for another reference than the one the run recorded is not accepted.
   */
  readonly complete?: (
    jobNames: readonly string[],
    jobId: string,
    reference: ScheduleReference,
    completion: ScheduleCompletion,
  ) => Promise<boolean>;
  /**
   * Resolves once the start of a firing running here is recorded: `false` when it lost its lease first. A target is
   * started only after that, so a result it reports at once finds its run.
   */
  readonly started?: (jobName: string, jobId: string) => Promise<boolean>;
}

/** The former service bridged onto `@nocobase/jobs`. */
export class LegacySchedulerService implements SchedulerService {
  private readonly targets = new Map<string, ScheduleTargetType>();
  private readonly definitions = new Map<string, ScheduleJob>();
  private warned = false;

  public constructor(private readonly options: LegacySchedulerOptions) {}

  private warn(method: string): void {
    if (this.warned) return;
    this.warned = true;
    this.options.logger?.warn(
      { method },
      `schedulerServiceToken.${method}() from @nocobase/app-plugin-scheduler is deprecated. ${MIGRATION_HINT}`,
    );
  }

  /** The jobs every former definition runs as. */
  public jobs(): readonly ScheduleJob[] {
    return [...this.definitions.values()];
  }

  public drain(): Promise<void> {
    this.warn('drain');
    return this.options.drain();
  }

  public registerTarget<TConfig extends JsonObject>(
    target: ScheduleTargetType<TConfig>,
  ): ScheduleTargetHandle {
    this.warn('registerTarget');
    if (this.targets.has(target.type))
      throw new Error(
        `Schedule target type already registered: ${target.type}`,
      );
    this.targets.set(target.type, target as unknown as ScheduleTargetType);
    return {
      type: target.type,
      reportCompletion: async (occurrenceId, reference, completion) => {
        // The firing's job id is the occurrence id the target was given; the schedules of this target type are the
        // job names it may have run under.
        const jobNames = [...this.definitions.values()]
          .filter(
            (job) =>
              (job.payload as { target?: { type?: string } } | undefined)
                ?.target?.type === target.type,
          )
          .map((job) => job.name);
        const recorded = await this.options.complete?.(
          jobNames,
          occurrenceId,
          { type: String(reference?.type), id: String(reference?.id) },
          {
            status: completion.status,
            ...(completion.reason ? { reason: completion.reason } : {}),
            ...(completion.result ? { result: completion.result } : {}),
          },
        );
        if (!recorded)
          this.options.logger?.warn(
            { type: target.type, occurrenceId, reference },
            'Ignored the completion of a schedule run that is not waiting for one',
          );
      },
    };
  }

  public defineSchedule(definition: ScheduleDefinition): void {
    this.warn('defineSchedule');
    const normalized = defineSchedule(definition);
    const name = legacyJobName(normalized.key);
    if (this.definitions.has(name))
      throw new Error(`Duplicate Schedule definition: ${normalized.key}`);
    const { cron, timezone, from, to, limit } = normalized.schedule;
    const job: ScheduleJob = {
      name,
      options: {
        cron,
        tz: timezone,
        // A former schedule's `from` is inclusive; the executor fires strictly after its start date.
        ...(from ? { startDate: new Date(from.getTime() - 1) } : {}),
        ...(to ? { endDate: to } : {}),
        ...(limit !== undefined ? { limit } : {}),
      },
      payload: { target: normalized.target },
      meta: {
        title: normalized.title,
        ...(normalized.description
          ? { description: normalized.description }
          : {}),
        visibility: 'business',
        overlap: 'skip',
        // Former schedules could always be switched off; they never could be run by hand.
        pausable: true,
        manualTrigger: false,
      },
      execute: async ({ jobId }) => {
        const { type, config } = normalized.target;
        const target = this.targets.get(type);
        if (!target) throw new Error('target-not-found');
        const validation = target.validate(config);
        if (!validation.valid)
          throw new Error(validation.reason ?? 'invalid-config');
        // Another instance took the schedule over before this start was recorded: its target is not started twice.
        if (this.options.started && !(await this.options.started(name, jobId)))
          throw new Error('start-not-recorded');
        const result = await target.start(config, {
          scheduleId: name,
          occurrenceId: jobId,
        });
        switch (result.state) {
          case 'completed':
            return result.result ? { ...result.result } : undefined;
          case 'accepted':
            // The run stays `waiting` until the target reports its result.
            return {
              accepted: { ...result.reference },
              ...(result.receipt ? { receipt: { ...result.receipt } } : {}),
              [SCHEDULE_OUTCOME]: {
                status: 'waiting',
                reference: {
                  type: String(result.reference.type),
                  id: String(result.reference.id),
                },
              },
            };
          case 'skipped':
            return {
              skipped: result.reason,
              [SCHEDULE_OUTCOME]: { status: 'skipped', reason: result.reason },
            };
          case 'failed':
            throw new Error(result.reason);
        }
      },
    };
    this.definitions.set(name, job);
    void this.options
      .addJob(job)
      ?.catch((error: unknown) =>
        this.options.logger?.error(
          { error, key: normalized.key },
          'Could not add a schedule defined with the deprecated defineSchedule()',
        ),
      );
  }
}
