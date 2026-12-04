import { Worker, type WorkerOptions } from 'node:worker_threads';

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
import {
  JOB_WORKER_PROTOCOL,
  toError,
  toErrorData,
  type JobWorkerTaskInput,
  type ScheduleWorkerTaskInput,
  type WorkerControlMessage,
  type WorkerResultMessage,
  type WorkerTaskInput,
} from './worker.js';

/** What `new Worker(entry)` accepts: a path, a `file:` or `data:` URL, or code with `eval: true`. */
export type WorkerEntry = string | URL;

/**
 * Native `WorkerOptions`, or a function returning them for each execution.
 * Use the function whenever `workerData` holds resources passed in
 * `transferList`: a transferred value is detached after one execution.
 */
export type WorkerOptionsInput<TTask> =
  WorkerOptions | ((task: TTask) => WorkerOptions);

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

export const createWorker: CreateWorker = (<TPayload>(
  entry: WorkerEntry,
  options: JobWorkerOptions<TPayload> | ScheduleWorkerOptions<TPayload>,
): JobClass<TPayload> | ScheduleJob<TPayload> => {
  if (typeof entry !== 'string' && !(entry instanceof URL)) {
    throw new TypeError('A worker entry must be a string or a URL.');
  }
  const abortTimeout = options.abortTimeout ?? DEFAULT_ABORT_TIMEOUT;
  if (!Number.isInteger(abortTimeout) || abortTimeout < 0) {
    throw new RangeError(
      'abortTimeout must be a non-negative integer of milliseconds.',
    );
  }
  const workerOptions = options.workerOptions;
  if (
    typeof workerOptions === 'object' &&
    workerOptions !== null &&
    (workerOptions.transferList?.length ?? 0) > 0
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

type Outcome =
  | { readonly status: 'done' }
  | { readonly status: 'interrupted' }
  | { readonly status: 'failed'; readonly error: Error };

/**
 * Starts one worker for one execution and settles once that worker has
 * exited, whatever happened: a result, a crash, an early exit or an abort.
 */
function runWorker<TTask extends WorkerTaskInput>(
  entry: WorkerEntry,
  workerOptions: WorkerOptionsInput<TTask> | undefined,
  abortTimeout: number,
  task: TTask,
  signal: AbortSignal,
  reportProgress: ((progress: number) => Promise<void>) | undefined,
): Promise<Outcome> {
  if (signal.aborted) return Promise.resolve({ status: 'interrupted' });
  let worker: Worker;
  try {
    const resolved =
      typeof workerOptions === 'function'
        ? workerOptions(task)
        : { ...workerOptions };
    worker = new Worker(entry, resolved);
  } catch (error) {
    return Promise.resolve({
      status: 'failed',
      error: new Error('The job worker failed to start.', { cause: error }),
    });
  }
  const started = worker;

  return new Promise<Outcome>((resolve) => {
    let outcome: Outcome | undefined;
    let progress: Promise<void> = Promise.resolve();
    let timer: NodeJS.Timeout | undefined;
    const post = (message: WorkerControlMessage): void => {
      try {
        started.postMessage(message);
      } catch {
        /* The worker has already exited; its exit settles the execution. */
      }
    };
    // Stays registered until the thread exits, so an abort can still end a
    // settled execution whose progress writes never return.
    const onAbort = (): void => {
      post({ protocol: JOB_WORKER_PROTOCOL, type: 'abort' });
      timer = setTimeout(() => void started.terminate(), abortTimeout);
    };
    const settle = (result: Outcome): void => {
      if (outcome) return;
      outcome = result;
      // Reports already received are stored before the thread goes, so none
      // of them arrives after the execution settles; then the thread goes,
      // whatever it left running.
      void progress.then(() => started.terminate());
    };
    const fail = (error: Error): void => {
      settle({ status: 'failed', error });
    };
    started.on('message', (message: unknown) => {
      try {
        receive(message);
      } catch (error) {
        // Whatever a malformed message breaks fails this execution only.
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    });
    const receive = (message: unknown): void => {
      if (outcome || !isProtocolMessage(message)) return;
      const invalid = invalidResult(message);
      if (invalid) {
        fail(invalid);
      } else if (message.type === 'done') {
        settle({ status: 'done' });
      } else if (message.type === 'fail') {
        settle(
          message.interrupted === true && signal.aborted
            ? { status: 'interrupted' }
            : { status: 'failed', error: toError(message.error) },
        );
      } else {
        const { id, progress: value } = message;
        progress = progress.then(async () => {
          try {
            if (!reportProgress) {
              throw new Error('Schedule jobs do not report progress.');
            }
            await reportProgress(value);
            post({
              protocol: JOB_WORKER_PROTOCOL,
              type: 'progress-result',
              id,
            });
          } catch (error) {
            post({
              protocol: JOB_WORKER_PROTOCOL,
              type: 'progress-result',
              id,
              error: toErrorData(error),
            });
          }
        });
      }
    };
    started.on('error', fail);
    started.on('messageerror', fail);
    started.once('exit', (code: number) => {
      signal.removeEventListener('abort', onAbort);
      if (timer) clearTimeout(timer);
      settle(
        signal.aborted
          ? { status: 'interrupted' }
          : {
              status: 'failed',
              error: new Error(
                `The job worker exited with code ${code} before reporting a result.`,
              ),
            },
      );
      // A thread can exit by itself while reports it sent are being stored.
      // The execution waits for them, as it does before terminating, unless
      // an abort ends the wait: a report completing after its attempt
      // settled never reaches subscribers.
      let finished = false;
      const finish = (): void => {
        if (finished) return;
        finished = true;
        signal.removeEventListener('abort', finish);
        started.removeAllListeners();
        resolve(outcome!);
      };
      if (signal.aborted) {
        finish();
        return;
      }
      signal.addEventListener('abort', finish, { once: true });
      void progress.then(finish);
    });
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      started.postMessage({ protocol: JOB_WORKER_PROTOCOL, type: 'run', task });
    } catch (error) {
      // Such as a payload structured clone cannot copy: the worker would wait
      // for its task forever.
      fail(
        new Error('The job worker could not receive its task.', {
          cause: error,
        }),
      );
    }
  });
}

function isProtocolMessage(value: unknown): value is WorkerResultMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { protocol?: unknown }).protocol === JOB_WORKER_PROTOCOL
  );
}

/** A hand-written entry may send anything under the tag; only well-formed results count. */
function invalidResult(message: WorkerResultMessage): Error | undefined {
  const fields = message as unknown as Record<string, unknown>;
  const valid =
    message.type === 'done' ||
    (message.type === 'fail' &&
      typeof fields.error === 'object' &&
      fields.error !== null &&
      typeof (fields.error as Record<string, unknown>).message === 'string' &&
      typeof (fields.error as Record<string, unknown>).name === 'string') ||
    (message.type === 'progress' &&
      Number.isInteger(fields.id) &&
      typeof fields.progress === 'number');
  return valid
    ? undefined
    : new TypeError(
        typeof fields.type === 'string'
          ? `The job worker sent an invalid ${JSON.stringify(fields.type)} message.`
          : 'The job worker sent a message with an invalid type.',
      );
}
