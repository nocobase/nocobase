// The worker-thread side of `createWorker`, published as `@nocobase/jobs/worker`.
// It defines the message protocol and imports nothing but Node itself, so a
// worker entry loads it without the rest of the package.
import { parentPort } from 'node:worker_threads';

/** Tags every control message, so a worker's own messages are never read as a result. */
export const JOB_WORKER_PROTOCOL = 'nocobase.jobs.worker/1';

/** What one ordinary task execution hands its worker. */
export interface JobWorkerTaskInput<TPayload = unknown> {
  readonly kind: 'job';
  readonly payload: TPayload;
  readonly jobId: string;
  readonly jobName: string;
  readonly enqueuedAt: Date;
  readonly runAt: Date;
  /** One-based execution starts, as in `JobExecutionContext`. */
  readonly attempt: number;
}

/** What one schedule firing hands its worker. */
export interface ScheduleWorkerTaskInput<TPayload = unknown> {
  readonly kind: 'schedule';
  readonly payload: TPayload;
  readonly jobId: string;
  readonly jobName: string;
  readonly scheduledAt: Date;
  readonly runAt: Date;
  readonly nextRunAt?: Date;
}

export type WorkerTaskInput<TPayload = unknown> =
  JobWorkerTaskInput<TPayload> | ScheduleWorkerTaskInput<TPayload>;

/** A failure as it crosses the thread boundary. */
export interface WorkerErrorData {
  readonly name: string;
  readonly message: string;
  readonly stack?: string;
}

/** Messages the main thread sends; `run` is always the first. */
export type WorkerControlMessage =
  | {
      readonly protocol: typeof JOB_WORKER_PROTOCOL;
      readonly type: 'run';
      readonly task: WorkerTaskInput;
    }
  | { readonly protocol: typeof JOB_WORKER_PROTOCOL; readonly type: 'abort' }
  | {
      readonly protocol: typeof JOB_WORKER_PROTOCOL;
      readonly type: 'progress-result';
      readonly id: number;
      readonly error?: WorkerErrorData;
    };

/** Messages a worker sends; the first `done` or `fail` settles the execution. */
export type WorkerResultMessage =
  | {
      readonly protocol: typeof JOB_WORKER_PROTOCOL;
      readonly type: 'progress';
      readonly id: number;
      readonly progress: number;
    }
  | { readonly protocol: typeof JOB_WORKER_PROTOCOL; readonly type: 'done' }
  | {
      readonly protocol: typeof JOB_WORKER_PROTOCOL;
      readonly type: 'fail';
      readonly error: WorkerErrorData;
      /** The work stopped because of `abort` and is not finished. */
      readonly interrupted?: boolean;
    };

export interface JobWorkerTask<
  TPayload = unknown,
> extends JobWorkerTaskInput<TPayload> {
  /** Aborted when the main thread sends `abort`, such as at shutdown. */
  readonly signal: AbortSignal;
  /** Resolves once the main thread's `reportProgress` has stored the value. */
  readonly reportProgress: (progress: number) => Promise<void>;
}

export interface ScheduleWorkerTask<
  TPayload = unknown,
> extends ScheduleWorkerTaskInput<TPayload> {
  readonly signal: AbortSignal;
}

export type WorkerTask<TPayload = unknown> =
  JobWorkerTask<TPayload> | ScheduleWorkerTask<TPayload>;

export type WorkerTaskHandler<TPayload = unknown> = (
  task: WorkerTask<TPayload>,
) => unknown;

/**
 * Runs `handler` for the task this worker was started for and reports how it
 * ended. Call it once, at the top level of the worker entry. The main thread
 * terminates the worker after the result, so the handler need not clean up
 * timers or listeners it leaves behind.
 */
export function runJobWorker<TPayload = unknown>(
  handler: WorkerTaskHandler<TPayload>,
): void {
  const port = parentPort;
  if (!port) throw new Error('runJobWorker() must run in a worker thread.');
  const controller = new AbortController();
  const progress = new Map<
    number,
    { resolve: () => void; reject: (error: Error) => void }
  >();
  let nextProgress = 0;
  let started = false;
  const send = (message: WorkerResultMessage): void => {
    port.postMessage(message);
  };
  port.on('message', (message: unknown) => {
    if (!isControlMessage(message)) return;
    if (message.type === 'abort') {
      controller.abort(
        new DOMException('The job execution was aborted.', 'AbortError'),
      );
    } else if (message.type === 'progress-result') {
      const pending = progress.get(message.id);
      progress.delete(message.id);
      if (message.error) pending?.reject(toError(message.error));
      else pending?.resolve();
    } else if (!started) {
      started = true;
      const { signal } = controller;
      const reportProgress = (value: number): Promise<void> =>
        new Promise((resolve, reject) => {
          const id = (nextProgress += 1);
          progress.set(id, { resolve, reject });
          send({
            protocol: JOB_WORKER_PROTOCOL,
            type: 'progress',
            id,
            progress: value,
          });
        });
      const task: WorkerTask<TPayload> =
        message.task.kind === 'job'
          ? {
              ...(message.task as JobWorkerTaskInput<TPayload>),
              signal,
              reportProgress,
            }
          : { ...(message.task as ScheduleWorkerTaskInput<TPayload>), signal };
      Promise.resolve()
        .then(() => handler(task))
        .then(
          () => send({ protocol: JOB_WORKER_PROTOCOL, type: 'done' }),
          (caught: unknown) =>
            send({
              protocol: JOB_WORKER_PROTOCOL,
              type: 'fail',
              error: toErrorData(caught),
              interrupted: signal.aborted && isInterruption(caught, signal),
            }),
        );
    }
  });
}

/**
 * The abort itself, an explicit `JobInterruptedError`, or an `AbortError`
 * caused by the abort, which Node APIs given `signal` throw. An `AbortError`
 * from another signal, such as a business timeout, stays a failure.
 */
function isInterruption(caught: unknown, signal: AbortSignal): boolean {
  if (caught === signal.reason) return true;
  if (!(caught instanceof Error)) return false;
  return (
    caught.name === 'JobInterruptedError' ||
    (caught.name === 'AbortError' && caught.cause === signal.reason)
  );
}

function isControlMessage(value: unknown): value is WorkerControlMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { protocol?: unknown }).protocol === JOB_WORKER_PROTOCOL
  );
}

/** Serializes any thrown value; structured clone would drop an Error's own fields. */
export function toErrorData(value: unknown): WorkerErrorData {
  if (value instanceof Error || isErrorLike(value)) {
    return {
      name: String(value.name),
      message: String(value.message),
      ...(typeof value.stack === 'string' ? { stack: value.stack } : {}),
    };
  }
  return { name: 'Error', message: String(value) };
}

export function toError(data: WorkerErrorData): Error {
  const error = new Error(data.message);
  error.name = data.name;
  if (typeof data.stack === 'string') error.stack = data.stack;
  return error;
}

function isErrorLike(
  value: unknown,
): value is { name: unknown; message: unknown; stack?: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'message' in value
  );
}
