import { addAbortListener } from 'node:events';

import {
  WorkerExitError,
  runWorkerTask,
  type WorkerEntry,
  type WorkerOptionsInput,
  type WorkerTaskOutcome,
} from '@nocobase/worker-thread';

import {
  Job,
  JobInterruptedError,
  type JobClass,
  type JobExecutionContext,
} from './job/types.js';
import { assertJobName } from './job/validation.js';
import type {
  ScheduleExecutionContext,
  ScheduleJob,
  ScheduleJobOption,
} from './schedule/types.js';
import { normalizeScheduleJob } from './schedule/validation.js';
import type {
  JobWorkerProgressRequest,
  JobWorkerTaskInput,
  ScheduleWorkerTaskInput,
  WorkerTaskInput,
} from './worker.js';

export type { WorkerEntry, WorkerOptionsInput };

interface WorkerSettings<TTask> {
  /** Native options; `transferList` resources must be created per execution. */
  readonly workerOptions?: WorkerOptionsInput<TTask>;
  /**
   * Milliseconds a worker has to report a result after its execution is
   * aborted before it is terminated. Defaults to 5000; `0` terminates at once.
   */
  readonly abortTimeout?: number;
}

export interface JobWorkerOptions<TPayload = unknown> extends WorkerSettings<
  JobWorkerTaskInput<TPayload>
> {
  readonly type: 'job';
  /** The returned class's stable static `jobName`. */
  readonly name: string;
}

export interface ScheduleWorkerOptions<
  TPayload = unknown,
> extends WorkerSettings<ScheduleWorkerTaskInput<TPayload>> {
  readonly type: 'schedule';
  readonly name: string;
  readonly options: ScheduleJobOption;
  readonly payload: TPayload;
}

/** Creates a job whose `execute` runs `entry` in a new worker thread for each execution. */
export interface CreateWorker {
  <TPayload = unknown>(
    entry: WorkerEntry,
    options: JobWorkerOptions<TPayload>,
  ): JobClass<TPayload>;
  <TPayload = unknown>(
    entry: WorkerEntry,
    options: ScheduleWorkerOptions<TPayload>,
  ): ScheduleJob<TPayload>;
}

const DEFAULT_ABORT_TIMEOUT = 5_000;
const MAX_TIMEOUT = 2_147_483_647;

export const createWorker: CreateWorker = (<TPayload>(
  entry: WorkerEntry,
  options: JobWorkerOptions<TPayload> | ScheduleWorkerOptions<TPayload>,
): JobClass<TPayload> | ScheduleJob<TPayload> => {
  if (typeof entry !== 'string' && !(entry instanceof URL)) {
    throw new TypeError('A worker entry must be a string or a URL.');
  }
  const abortTimeout = options.abortTimeout ?? DEFAULT_ABORT_TIMEOUT;
  // Checked here as well, so a mistake surfaces at registration, not at the
  // first execution.
  if (
    !Number.isInteger(abortTimeout) ||
    abortTimeout < 0 ||
    abortTimeout > MAX_TIMEOUT
  ) {
    throw new RangeError(
      `abortTimeout must be an integer between 0 and ${MAX_TIMEOUT} milliseconds.`,
    );
  }
  const workerOptions = options.workerOptions;
  if (
    typeof workerOptions === 'object' &&
    workerOptions !== null &&
    workerOptions.transferList !== undefined
  ) {
    // The first execution detaches transferred values; the next would fail.
    throw new TypeError(
      'Static workerOptions must not have a transferList: pass a function that creates workerData and transferList for each execution.',
    );
  }
  if (
    workerOptions !== undefined &&
    typeof workerOptions !== 'function' &&
    (typeof workerOptions !== 'object' || workerOptions === null)
  ) {
    throw new TypeError(
      'workerOptions must be an object or a function returning one.',
    );
  }
  if (options.type === 'job') {
    return createJobClass(entry, options, abortTimeout);
  }
  if (options.type === 'schedule') {
    return createScheduleJob(entry, options, abortTimeout);
  }
  throw new TypeError('createWorker() needs type "job" or "schedule".');
}) as CreateWorker;

function createJobClass<TPayload>(
  entry: WorkerEntry,
  options: JobWorkerOptions<TPayload>,
  abortTimeout: number,
): JobClass<TPayload> {
  assertJobName(options.name);
  const { workerOptions } = options;
  class WorkerJob extends Job<TPayload> {
    public async execute(context: JobExecutionContext): Promise<void> {
      const outcome = await runWorker(
        entry,
        workerOptions,
        abortTimeout,
        {
          kind: 'job',
          payload: this.payload,
          jobId: context.jobId,
          jobName: context.jobName,
          enqueuedAt: context.enqueuedAt,
          runAt: context.runAt,
          attempt: context.attempt,
        },
        context.signal,
        context.reportProgress,
      );
      if (outcome.status === 'interrupted') throw new JobInterruptedError();
      if (outcome.status === 'failed') throw outcome.error;
    }
  }
  // An own, read-only identity, as registerJob() requires of every class.
  Object.defineProperty(WorkerJob, 'jobName', {
    value: options.name,
    enumerable: true,
  });
  return WorkerJob as unknown as JobClass<TPayload>;
}

function createScheduleJob<TPayload>(
  entry: WorkerEntry,
  options: ScheduleWorkerOptions<TPayload>,
  abortTimeout: number,
): ScheduleJob<TPayload> {
  const { name, payload, workerOptions } = options;
  const job: ScheduleJob<TPayload> = {
    name,
    options: options.options,
    payload,
    async execute(context: ScheduleExecutionContext): Promise<void> {
      const outcome = await runWorker(
        entry,
        workerOptions,
        abortTimeout,
        {
          kind: 'schedule',
          payload,
          jobId: context.jobId,
          jobName: name,
          scheduledAt: context.scheduledAt,
          runAt: context.runAt,
          ...(context.nextRunAt ? { nextRunAt: context.nextRunAt } : {}),
        },
        context.signal,
        undefined,
      );
      if (outcome.status === 'interrupted') {
        const reason: unknown = context.signal.reason;
        throw reason instanceof Error
          ? reason
          : new Error('The schedule worker was interrupted.');
      }
      if (outcome.status === 'failed') throw outcome.error;
    },
  };
  normalizeScheduleJob(job);
  return job;
}

/**
 * Runs one execution in its own worker and settles once that worker has
 * exited. Reports received before the result are stored first, unless an
 * abort ends the wait, so none reaches subscribers after the attempt settles.
 */
async function runWorker<TTask extends WorkerTaskInput>(
  entry: WorkerEntry,
  workerOptions: WorkerOptionsInput<TTask> | undefined,
  abortTimeout: number,
  task: TTask,
  signal: AbortSignal,
  reportProgress: ((progress: number) => Promise<void>) | undefined,
): Promise<WorkerTaskOutcome> {
  let stored: Promise<void> = Promise.resolve();
  const outcome = await runWorkerTask<TTask, unknown, unknown, void>({
    entry,
    task,
    workerOptions,
    abortTimeout,
    signal,
    onRequest:
      reportProgress &&
      ((request) => {
        if (!isProgressRequest(request)) {
          throw new TypeError('A job worker can only request progress.');
        }
        // Reports are stored in the order the worker sent them.
        const write = stored.then(() => reportProgress(request.progress));
        stored = write.catch(() => {});
        return write;
      }),
  });
  // A worker that exits without a result once the execution was aborted
  // stopped for the abort, as a terminated one did.
  const result: WorkerTaskOutcome =
    outcome.status === 'failed' &&
    outcome.error instanceof WorkerExitError &&
    signal.aborted
      ? { status: 'interrupted' }
      : outcome;
  if (!signal.aborted) {
    let subscription: Disposable | undefined;
    try {
      await Promise.race([
        stored,
        new Promise<void>((resolve) => {
          subscription = addAbortListener(signal, () => resolve());
        }),
      ]);
    } finally {
      subscription?.[Symbol.dispose]();
    }
  }
  return result;
}

function isProgressRequest(value: unknown): value is JobWorkerProgressRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'progress' &&
    typeof (value as { progress?: unknown }).progress === 'number'
  );
}
