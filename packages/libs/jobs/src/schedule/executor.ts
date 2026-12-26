import { randomUUID } from 'node:crypto';
import { logExecution } from '../logging.js';
import type {
  ScheduleGovernor,
  RegisteredScheduleDescriptor,
} from '../types.js';
import type {
  ScheduleTriggerKind,
  ScheduleTriggerOptions,
  ScheduleTriggerReceipt,
} from './types.js';
import { sameRule, stableStringify } from './rules.js';
import {
  ScheduleReceiptCode,
  type JobScheduler,
  type ScheduleEvent,
  type ScheduleExecutionContext,
  type ScheduleExecutor,
  type ScheduleJob,
  type ScheduleReceipt,
  type ScheduleSetupOptions,
  type Subscriber,
} from './types.js';
import type { JobsLogger, Unsubscribe } from '../types.js';
import {
  assertValidJobName,
  normalizeScheduleJob,
  type NormalizedScheduleJob,
  type ScheduleRule,
} from './validation.js';

/** Raised for a firing whose job has no handler on the executing instance. */
export class ScheduleHandlerNotRegisteredError extends Error {
  public readonly jobName: string;

  public constructor(jobName: string) {
    super(
      `No handler is registered for schedule job "${jobName}" on this instance.`,
    );
    this.name = 'ScheduleHandlerNotRegisteredError';
    this.jobName = jobName;
  }
}

/** Execution settings stored with a rule, such as `attempts`. */
export type ScheduleExecutionSettings = Readonly<Record<string, unknown>>;

/** A rule as a backend holds it. */
export interface StoredScheduleRule {
  readonly options: ScheduleRule;
  readonly payload: unknown;
  readonly settings: ScheduleExecutionSettings;
  readonly nextRunAt?: Date;
}

export interface ScheduleRuleWrite {
  readonly name: string;
  readonly options: ScheduleRule;
  readonly payload: unknown;
  readonly settings: ScheduleExecutionSettings;
  /** Only ever set when the backend holds no rule of this name. */
  readonly immediately: boolean;
}

/** One firing about to run a handler. */
export interface ScheduleRun {
  readonly trigger?: ScheduleTriggerKind;
  readonly attempt?: number;
  readonly payload?: unknown;
  readonly jobId: string;
  readonly jobName: string;
  readonly scheduledAt: Date;
  readonly runAt: Date;
  readonly nextRunAt?: Date;
  readonly signal: AbortSignal;
}

/** What a backend calls back into while consuming. */
export interface ScheduleRunner {
  /** Emits lifecycle events and runs the registered handler; rejects with {@link ScheduleHandlerNotRegisteredError} when there is none. */
  run(run: ScheduleRun): Promise<void>;
  /** A local overlap can be discarded even when all execution slots are busy. */
  willSkip?(jobName: string): boolean;
  hasHandler(jobName: string): boolean;
  /** Delivers an event to this executor's subscribers, in emission order. */
  emit(event: ScheduleEvent): void;
}

/**
 * The storage and execution half of an executor. The shared executor keeps
 * handlers, subscribers, validation and the comparison that skips unchanged
 * writes; a backend only reads, writes and fires rules.
 */
export interface ScheduleBackend {
  triggerNow(input: {
    readonly name: string;
    readonly jobId: string;
    readonly payload: unknown;
  }): Promise<void>;
  /** Settings this executor writes with every rule and compares on the next write. */
  readonly settings: ScheduleExecutionSettings;
  open(): Promise<void>;
  read(name: string): Promise<StoredScheduleRule | undefined>;
  /** Writes a rule, replacing any other of the name, and returns its next planned firing. */
  write(rule: ScheduleRuleWrite): Promise<Date | undefined>;
  remove(name: string): Promise<boolean>;
  count(): Promise<number>;
  list(start: number, end: number): Promise<JobScheduler[]>;
  consume(runner: ScheduleRunner): Promise<void>;
  /** Stops consuming, aborts and awaits running handlers, and releases resources. */
  close(): Promise<void>;
}

type ExecutorState = 'created' | 'setting-up' | 'ready' | 'closed';

interface PendingJob {
  readonly job: NormalizedScheduleJob;
  readonly payload: unknown;
}

const upserted = (jobName: string, scheduledAt?: Date): ScheduleReceipt => ({
  jobName,
  code: ScheduleReceiptCode.Upserted,
  message: 'Job upserted',
  ...(scheduledAt ? { scheduledAt } : {}),
});

export class BackendScheduleExecutor implements ScheduleExecutor {
  private state: ExecutorState = 'created';
  private readonly handlers = new Map<string, ScheduleJob>();
  private readonly pending = new Map<string, PendingJob>();
  private readonly subscribers = new Set<Subscriber>();
  private delivery: Promise<void> = Promise.resolve();
  private setupPromise: Promise<void> | undefined;
  private shutdownPromise: Promise<void> | undefined;
  private opened = false;
  private consumeRequested = false;

  public constructor(
    private readonly backend: ScheduleBackend,
    private readonly logger: JobsLogger | undefined,
  ) {}

  private readonly activeJobs = new Set<string>();
  private scope = '';
  private backendName = 'memory';
  private governor: ScheduleGovernor | undefined;
  public configure(
    scope: string,
    backendName: string,
    governor?: ScheduleGovernor,
  ): void {
    this.scope = scope;
    this.backendName = backendName;
    this.governor = governor;
  }
  private visible(name: string): boolean {
    return (
      (this.handlers.get(name)?.meta?.visibility ?? 'internal') !== 'internal'
    );
  }
  private descriptor(job: ScheduleJob): RegisteredScheduleDescriptor {
    const meta = job.meta;
    return {
      scope: this.scope,
      backendName: this.backendName,
      job: {
        name: job.name,
        options: job.options,
        payload: job.payload,
        execute: (context) => job.execute(context),
        meta: {
          ...meta,
          visibility: meta?.visibility ?? 'internal',
          overlap: meta?.overlap ?? 'skip',
          manualTrigger: meta?.manualTrigger ?? false,
          pausable: meta?.pausable ?? false,
        },
      },
    };
  }
  public descriptors(): readonly RegisteredScheduleDescriptor[] {
    return [...this.handlers.values()].map((job) => this.descriptor(job));
  }

  public async triggerNow(
    name: string,
    options: ScheduleTriggerOptions = {},
  ): Promise<ScheduleTriggerReceipt> {
    assertValidJobName(name);
    await this.whenReady('triggerNow');
    const job = this.handlers.get(name);
    if (!job) throw new ScheduleHandlerNotRegisteredError(name);
    const jobId = options.jobId ?? randomUUID();
    const enqueuedAt = new Date();
    await this.backend.triggerNow({
      name,
      jobId,
      payload: options.payload === undefined ? job.payload : options.payload,
    });
    return { jobName: name, jobId, enqueuedAt };
  }

  public async addJob<TPayload = unknown>(
    job: ScheduleJob<TPayload>,
    registerOnly: boolean = false,
  ): Promise<ScheduleReceipt> {
    this.assertOpen();
    const normalized = normalizeScheduleJob(job, this.logger);
    this.handlers.set(normalized.name, job);
    if (registerOnly) {
      this.pending.delete(normalized.name);
      return {
        jobName: normalized.name,
        code: ScheduleReceiptCode.HandlerRegistered,
        message: 'Handler registered',
      };
    }
    if (this.state === 'created') {
      // Nothing is written before setup(): the rule is written there, before
      // any worker starts, so a due firing never meets a missing handler.
      this.pending.set(normalized.name, {
        job: normalized,
        payload: job.payload,
      });
      return upserted(normalized.name);
    }
    if (this.state === 'setting-up') await this.setupPromise;
    this.assertOpen();
    return this.upsert(normalized, job.payload);
  }

  public async removeJob(name: string): Promise<ScheduleReceipt> {
    assertValidJobName(name);
    await this.whenReady('removeJob');
    // The handler stays registered: another instance may add the job again,
    // and this instance must still be able to run it when it does.
    return (await this.backend.remove(name))
      ? {
          jobName: name,
          code: ScheduleReceiptCode.Removed,
          message: 'Job removed',
        }
      : {
          jobName: name,
          code: ScheduleReceiptCode.NotExisted,
          message: 'Job not existed',
        };
  }

  public async countJob(): Promise<number> {
    await this.whenReady('countJob');
    return this.backend.count();
  }

  public async listJob(start: number, end: number): Promise<JobScheduler[]> {
    await this.whenReady('listJob');
    return this.backend.list(start, end);
  }

  public async getJob(name: string): Promise<JobScheduler | undefined> {
    assertValidJobName(name);
    await this.whenReady('getJob');
    const stored = await this.backend.read(name);
    return stored
      ? {
          jobName: name,
          options: stored.options,
          payload: stored.payload,
          ...(stored.nextRunAt ? { nextRunAt: stored.nextRunAt } : {}),
        }
      : undefined;
  }

  public subscribe(subscriber: Subscriber): Unsubscribe {
    this.subscribers.add(subscriber);
    return () => {
      this.subscribers.delete(subscriber);
    };
  }

  public setup(options: ScheduleSetupOptions = {}): Promise<void> {
    this.assertOpen();
    // A maintenance caller can open a shared scope before its owner starts.
    // Concurrent callers join the same setup, and consumption only upgrades.
    if (options.consume !== false && !this.consumeRequested) {
      this.consumeRequested = true;
      if (this.state === 'ready') this.setupPromise = this.runSetup();
    }
    this.setupPromise ??= this.runSetup();
    return this.setupPromise;
  }

  public shutdown(): Promise<void> {
    this.shutdownPromise ??= this.runShutdown();
    return this.shutdownPromise;
  }

  private async runSetup(): Promise<void> {
    this.state = 'setting-up';
    try {
      if (!this.opened) await this.openBackend();
      if (this.consumeRequested) await this.backend.consume(this.runner);
      this.pending.clear();
      // shutdown() may have been called while this ran; it closes what was opened.
      if (this.state === 'setting-up') this.state = 'ready';
    } catch (error) {
      // A failed setup releases what it acquired and may be retried.
      if (this.state === 'setting-up') {
        this.setupPromise = undefined;
        this.consumeRequested = false;
        this.state = 'created';
      }
      if (this.opened) {
        this.opened = false;
        await this.backend.close().catch((closeError: unknown) => {
          this.logger?.error(
            { error: closeError },
            'Failed to release schedule resources after a failed setup',
          );
        });
      }
      throw error;
    }
  }

  private async openBackend(): Promise<void> {
    await this.backend.open();
    this.opened = true;
    for (const { job, payload } of this.pending.values()) {
      await this.upsert(job, payload);
    }
    if (this.governor?.onScopeReady) {
      // Public executor methods wait for this setup. Give the hook direct, temporary access instead.
      let active = true;
      const backend = () => {
        if (!active) throw new Error('Schedule setup context has expired.');
        return this.backend;
      };
      try {
        await this.governor.onScopeReady(
          this.scope,
          [...this.handlers.keys()].filter((name) => this.visible(name)),
          {
            hasHandler: (name) => this.handlers.has(name),
            listRules: (start, end) => backend().list(start, end),
            removeRule: (name) => backend().remove(name),
          },
        );
      } finally {
        active = false;
      }
    }
  }

  private async runShutdown(): Promise<void> {
    const setup = this.setupPromise;
    this.state = 'closed';
    if (setup) await setup.catch(() => undefined);
    const errors: unknown[] = [];
    if (this.opened) {
      this.opened = false;
      try {
        await this.backend.close();
      } catch (error) {
        errors.push(error);
      }
    }
    this.pending.clear();
    this.handlers.clear();
    try {
      // Closing can fail while previously emitted events are still queued.
      await this.delivery;
    } catch (error) {
      errors.push(error);
    } finally {
      this.subscribers.clear();
    }
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1) {
      throw new AggregateError(errors, 'Schedule executor shutdown failed.');
    }
  }

  private async upsert(
    job: NormalizedScheduleJob,
    payload: unknown,
  ): Promise<ScheduleReceipt> {
    if (this.governor && this.visible(job.name)) {
      const { enabled, remainingLimit } = await this.governor.onBeforeWrite(
        this.descriptor(this.handlers.get(job.name)!),
      );
      if (!enabled || remainingLimit === 0) {
        await this.backend.remove(job.name);
        return {
          jobName: job.name,
          code: ScheduleReceiptCode.HandlerRegistered,
          message: 'Handler registered',
        };
      }
      if (remainingLimit !== undefined) {
        if (!Number.isSafeInteger(remainingLimit) || remainingLimit < 0)
          throw new Error('Invalid remainingLimit from schedule governor.');
        job = { ...job, options: { ...job.options, limit: remainingLimit } };
      }
    }
    const existing = await this.backend.read(job.name);
    if (existing && this.unchanged(existing, job, payload)) {
      // An upsert would drop the firing already planned (even one that is due
      // and waiting), restart `limit` and fire `immediately` again.
      return upserted(job.name, existing.nextRunAt);
    }
    const scheduledAt = await this.backend.write({
      name: job.name,
      options: job.options,
      payload,
      settings: this.backend.settings,
      immediately: job.immediately && !existing,
    });
    return upserted(job.name, scheduledAt);
  }

  private unchanged(
    existing: StoredScheduleRule,
    job: NormalizedScheduleJob,
    payload: unknown,
  ): boolean {
    return (
      sameRule(existing.options, job.options) &&
      stableStringify(existing.payload) === stableStringify(payload) &&
      stableStringify(existing.settings) ===
        stableStringify(this.backend.settings)
    );
  }

  private async whenReady(operation: string): Promise<void> {
    this.assertOpen();
    if (this.state === 'setting-up') await this.setupPromise;
    if (this.state !== 'ready') {
      throw new Error(
        `Call setup() before ${operation}(): the schedule backend is not open yet.`,
      );
    }
  }

  private assertOpen(): void {
    if (this.state === 'closed') {
      throw new Error('The schedule executor has been shut down.');
    }
  }

  private async execute(run: ScheduleRun): Promise<void> {
    const {
      jobName,
      jobId,
      scheduledAt,
      runAt,
      nextRunAt,
      signal,
      trigger = 'scheduled',
      attempt = 1,
    } = run;
    const { scope, backendName } = this;
    const base = {
      scope,
      backendName,
      jobName,
      jobId,
      scheduledAt,
      runAt,
      trigger,
      attempt,
      ...(nextRunAt ? { nextRunAt } : {}),
    };
    const handler = this.handlers.get(jobName);
    const governor = this.visible(jobName) ? this.governor : undefined;
    const overlap = handler?.meta?.overlap ?? 'skip';
    const local = !governor?.onBeforeRun && overlap === 'skip';
    let acquired = false;
    const duration = () => Math.max(0, Date.now() - runAt.getTime());
    try {
      const skip = governor?.onBeforeRun
        ? (await governor.onBeforeRun({
            scope,
            jobName,
            jobId,
            trigger,
            overlap,
          })) === 'skip'
        : local && this.activeJobs.has(jobName);
      if (skip) {
        this.runner.emit({
          ...base,
          name: 'ScheduleSkipped',
          reason: 'overlap',
          durationMs: duration(),
        });
        return;
      }
      if (local) {
        this.activeJobs.add(jobName);
        acquired = true;
      }
      this.runner.emit({ ...base, name: 'ScheduleStart' });
      if (!handler) throw new ScheduleHandlerNotRegisteredError(jobName);
      const context: ScheduleExecutionContext = {
        trigger,
        jobId,
        scheduledAt,
        runAt,
        ...(nextRunAt ? { nextRunAt } : {}),
        signal,
      };
      const target =
        trigger === 'manual' &&
        run.payload !== undefined &&
        run.payload !== handler.payload
          ? (Object.create(handler, {
              payload: { value: run.payload, enumerable: true },
            }) as ScheduleJob)
          : handler;
      const result = await target.execute(context);
      this.runner.emit({
        ...base,
        name: 'ScheduleEnd',
        durationMs: duration(),
        ...(result ? { result } : {}),
      });
    } catch (caught) {
      const error =
        caught instanceof Error ? caught : new Error(String(caught));
      const interrupted =
        signal.aborted &&
        (caught === signal.reason || error.name === 'AbortError');
      this.runner.emit({
        ...base,
        name: 'ScheduleError',
        durationMs: duration(),
        error,
        reason: interrupted
          ? 'interrupted'
          : error instanceof ScheduleHandlerNotRegisteredError
            ? 'handler-not-registered'
            : 'execute-failed',
      });
      throw error;
    } finally {
      if (acquired) this.activeJobs.delete(jobName);
    }
  }

  private readonly runner: ScheduleRunner = {
    run: (run) => this.execute(run),
    willSkip: (name) =>
      this.activeJobs.has(name) &&
      this.handlers.get(name)?.meta?.overlap !== 'allow' &&
      !(this.visible(name) && this.governor?.onBeforeRun),
    hasHandler: (name) => this.handlers.has(name),
    emit: (event) => {
      logExecution(this.logger, this.scope, event);
      const subscribers = [...this.subscribers];
      const governor = this.visible(event.jobName) ? this.governor : undefined;
      // Existing unannotated schedules exposed shutdown as execute-failed to
      // local subscribers. Keep that contract without logging a false failure.
      if (
        event.reason === 'interrupted' &&
        event.trigger === 'scheduled' &&
        !this.handlers.get(event.jobName)?.meta
      ) {
        event = { ...event, reason: 'execute-failed' };
      }
      if (governor) subscribers.unshift((value) => governor.onEvent(value));
      if (!subscribers.length) return;
      this.delivery = this.delivery.then(async () => {
        for (const subscriber of subscribers) {
          try {
            await subscriber(event);
          } catch (error) {
            try {
              this.logger?.error(
                { error, event: event.name, jobName: event.jobName },
                'A schedule event subscriber failed',
              );
            } catch {
              /* Keep delivery independent of diagnostics. */
            }
          }
        }
      });
    },
  };
}
