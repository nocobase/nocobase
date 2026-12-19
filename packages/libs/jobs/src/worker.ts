// Loaded inside worker threads as well as on the main thread: keep this module
// free of runtime imports so a worker can load it on its own.
import type { RemoteApi } from '@nocobase/worker-thread';

import type { JobExecutionContext } from './job/types.js';
import type {
  ScheduleExecutionContext,
  ScheduleJob,
} from './schedule/types.js';

export type { RemoteApi };

/** What a worker execution can use besides its ordinary execution context. */
export interface WorkerContext<THost = object> {
  /** The main-thread methods the consumer exposed through `createWorkerRpc`. */
  readonly host: RemoteApi<THost>;
}

// Shared by every copy of this module, so a subclass is recognized even when
// the declaring module resolved another copy of the package.
const workerJobBrand: unique symbol = Symbol.for('@nocobase/jobs.WorkerJob');

/**
 * An ordinary job whose `execute` runs in a worker thread. Subclasses declare
 * a stable `static readonly jobName` and take only their payload. Register the
 * class `jobs.createWorker` returns, not this one.
 */
export abstract class WorkerJob<TPayload = unknown, THost = object> {
  public readonly payload: TPayload;

  public constructor(payload: TPayload) {
    this.payload = payload;
  }

  public abstract execute(
    context: JobExecutionContext,
    worker: WorkerContext<THost>,
  ): Promise<void>;
}

Object.defineProperty(WorkerJob, workerJobBrand, { value: true });

/** Whether `value` is a class extending `WorkerJob`, other than `WorkerJob` itself. */
export function isWorkerJobClass(value: unknown): boolean {
  return (
    typeof value === 'function' &&
    value !== WorkerJob &&
    (value as unknown as Record<symbol, unknown>)[workerJobBrand] === true
  );
}

/** A concrete `WorkerJob` subclass with its static `jobName`. */
export interface WorkerJobClass<TPayload = unknown, THost = object> {
  readonly jobName: string;
  new (payload: TPayload): WorkerJob<TPayload, THost>;
}

/** A schedule job, still an object, whose `execute` runs in a worker thread. */
export interface WorkerScheduleJob<
  TPayload = unknown,
  THost = object,
> extends Omit<ScheduleJob<TPayload>, 'execute'> {
  execute(
    context: ScheduleExecutionContext,
    worker: WorkerContext<THost>,
  ): Promise<void>;
}

/** What one execution of a native ordinary-job entry receives as its task. */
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

/** What one firing of a native schedule entry receives as its task. */
export interface ScheduleWorkerTaskInput<TPayload = unknown> {
  readonly kind: 'schedule';
  readonly trigger: ScheduleExecutionContext['trigger'];
  readonly payload: TPayload;
  readonly jobId: string;
  readonly jobName: string;
  readonly scheduledAt: Date;
  readonly runAt: Date;
  readonly nextRunAt?: Date;
}

export type WorkerTaskInput<TPayload = unknown> =
  JobWorkerTaskInput<TPayload> | ScheduleWorkerTaskInput<TPayload>;
