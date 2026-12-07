// The worker-thread side of `createWorker`, published as `@nocobase/jobs/worker`.
// It builds on `@nocobase/worker-thread/worker` and imports nothing else, so a
// worker entry loads it without the rest of the package.
import { serveWorkerTask } from '@nocobase/worker-thread/worker';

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

/** The request an ordinary task's worker sends to store its progress. */
export interface JobWorkerProgressRequest {
  readonly type: 'progress';
  readonly progress: number;
}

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
  serveWorkerTask<
    WorkerTaskInput<TPayload>,
    undefined,
    JobWorkerProgressRequest,
    void
  >(async (input, { signal, request }) => {
    const task: WorkerTask<TPayload> =
      input.kind === 'job'
        ? {
            ...input,
            signal,
            reportProgress: (progress) =>
              request({ type: 'progress', progress }),
          }
        : { ...input, signal };
    try {
      await handler(task);
    } catch (error) {
      // An explicit JobInterruptedError after the abort means the work
      // stopped for it, as the signal's own reason does.
      if (
        signal.aborted &&
        error instanceof Error &&
        error.name === 'JobInterruptedError'
      ) {
        throw signal.reason;
      }
      throw error;
    }
    return undefined;
  });
}
