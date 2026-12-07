import { addAbortListener } from 'node:events';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  runWorker,
  type WorkerEntry,
  type WorkerOptionsInput,
  type WorkerOutcome,
  type WorkerRpc,
} from '@nocobase/worker-thread';

import {
  Job,
  JobInterruptedError,
  type JobClass,
  type JobExecutionContext,
} from './job/types.js';
import { assertJobName, assertJobProgress } from './job/validation.js';
import type {
  ScheduleExecutionContext,
  ScheduleJob,
  ScheduleJobOption,
} from './schedule/types.js';
import { normalizeScheduleJob } from './schedule/validation.js';
import { isWorkerJobClass } from './worker.js';
import type {
  JobWorkerTaskInput,
  ScheduleWorkerTaskInput,
  WorkerJob,
  WorkerJobClass,
  WorkerScheduleJob,
  WorkerTaskInput,
} from './worker.js';

export type { WorkerEntry, WorkerOptionsInput, WorkerRpc };

/** What a module may export for `createWorker`. */
export type WorkerModuleExport =
  | WorkerJobClass<any, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  | WorkerScheduleJob<any, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** The main-thread job `createWorker` returns for a module's export. */
export type WorkerModuleResult<T extends WorkerModuleExport> =
  T extends WorkerJobClass<infer TPayload, infer _THost>
    ? JobClass<TPayload>
    : T extends WorkerScheduleJob<infer TPayload, infer _THost>
      ? ScheduleJob<TPayload>
      : never;

/** The host methods a module's export expects in its `WorkerContext`. */
export type WorkerModuleHost<T extends WorkerModuleExport> =
  T extends abstract new (payload: never) => WorkerJob<unknown, infer THost>
    ? THost
    : T extends WorkerScheduleJob<unknown, infer THost>
      ? THost
      : object;

interface WorkerSettings {
  /**
   * Milliseconds a worker has to finish after its execution is aborted before
   * it is terminated. Defaults to 5000; `0` terminates at once.
   */
  readonly abortTimeout?: number;
}

interface ModuleWorkerSettings extends WorkerSettings {
  /** The export holding the declaration. Defaults to `default`. */
  readonly exportName?: string;
}

/** Whether a module's export calls host methods; unknown exports may not. */
type NeedsRpc<T extends WorkerModuleExport> = 0 extends 1 & WorkerModuleHost<T>
  ? false
  : [keyof WorkerModuleHost<T>] extends [never]
    ? false
    : true;

/**
 * The host an export requires, with every method rewritten as a function
 * property. TypeScript compares method-syntax parameters bivariantly, which
 * would accept a callback that only handles a narrower argument; function
 * properties are compared strictly, so the rpc must accept every argument the
 * export may send.
 */
export type StrictHost<THost> = {
  readonly [K in keyof THost]: THost[K] extends (
    ...args: infer TArgs
  ) => infer TResult
    ? (...args: TArgs) => TResult
    : StrictHost<THost[K]>;
};

/** Options of module mode; `rpc` is required when the export uses host methods. */
export type ModuleWorkerOptions<T extends WorkerModuleExport> =
  ModuleWorkerSettings &
    (NeedsRpc<T> extends true
      ? { readonly rpc: WorkerRpc<StrictHost<WorkerModuleHost<T>>> }
      : { readonly rpc?: WorkerRpc });

interface NativeWorkerSettings<TTask> extends WorkerSettings {
  readonly mode: 'native';
  /** Native options; `transferList` resources must be created per execution. */
  readonly workerOptions?: WorkerOptionsInput<TTask>;
  readonly rpc?: WorkerRpc;
}

export interface NativeJobWorkerOptions<
  TPayload = unknown,
> extends NativeWorkerSettings<JobWorkerTaskInput<TPayload>> {
  readonly type: 'job';
  /** The returned class's stable static `jobName`. */
  readonly name: string;
}

export interface NativeScheduleWorkerOptions<
  TPayload = unknown,
> extends NativeWorkerSettings<ScheduleWorkerTaskInput<TPayload>> {
  readonly type: 'schedule';
  readonly name: string;
  readonly options: ScheduleJobOption;
  readonly payload: TPayload;
}

/**
 * Adapts work that runs in a new worker thread for each execution to the
 * existing job interfaces.
 *
 * Module mode loads a module exporting a `WorkerJob` subclass or a
 * `WorkerScheduleJob` object and resolves to a `JobClass` or `ScheduleJob`.
 * Native mode (`mode: 'native'`) takes any `new Worker` entry calling
 * `defineWorker` from `@nocobase/worker-thread/worker`, with its registration
 * details, and returns the job at once.
 */
export interface CreateWorker {
  <TPayload = unknown>(
    entry: WorkerEntry,
    options: NativeJobWorkerOptions<TPayload>,
  ): JobClass<TPayload>;
  <TPayload = unknown>(
    entry: WorkerEntry,
    options: NativeScheduleWorkerOptions<TPayload>,
  ): ScheduleJob<TPayload>;
  <T extends WorkerModuleExport = WorkerModuleExport>(
    entry: string | URL,
    ...options: NeedsRpc<T> extends true
      ? [options: ModuleWorkerOptions<T>]
      : [options?: ModuleWorkerOptions<T>]
  ): Promise<WorkerModuleResult<T>>;
}

interface ModuleTask {
  readonly module: string;
  readonly exportName: string;
  readonly input: WorkerTaskInput;
}

interface Execution<TTask> {
  readonly entry: WorkerEntry;
  readonly workerOptions?: WorkerOptionsInput<TTask>;
  readonly abortTimeout: number;
  readonly rpc?: WorkerRpc;
}

const DEFAULT_ABORT_TIMEOUT = 5_000;
const MAX_TIMEOUT = 2_147_483_647;
// The shared entry loads module-mode declarations inside the worker.
const moduleEntry = new URL(
  import.meta.url.endsWith('.ts') ? './worker-entry.ts' : './worker-entry.js',
  import.meta.url,
);

export const createWorker: CreateWorker = ((
  entry: WorkerEntry,
  options?:
    | NativeJobWorkerOptions
    | NativeScheduleWorkerOptions
    | (ModuleWorkerSettings & { readonly rpc?: WorkerRpc }),
): JobClass | ScheduleJob | Promise<JobClass | ScheduleJob> => {
  if (
    typeof options === 'object' &&
    options !== null &&
    'mode' in options &&
    options.mode === 'native'
  ) {
    return createNativeWorker(entry, options, abortTimeoutOf(options));
  }
  // Module mode reports every problem through its promise.
  return createModuleWorker(entry, options);
}) as CreateWorker;

function abortTimeoutOf(options: WorkerSettings | undefined): number {
  const abortTimeout = options?.abortTimeout ?? DEFAULT_ABORT_TIMEOUT;
  if (
    !Number.isInteger(abortTimeout) ||
    abortTimeout < 0 ||
    abortTimeout > MAX_TIMEOUT
  ) {
    throw new RangeError(
      `abortTimeout must be an integer between 0 and ${MAX_TIMEOUT} milliseconds.`,
    );
  }
  return abortTimeout;
}

function createNativeWorker(
  entry: WorkerEntry,
  options: NativeJobWorkerOptions | NativeScheduleWorkerOptions,
  abortTimeout: number,
): JobClass | ScheduleJob {
  if (typeof entry !== 'string' && !(entry instanceof URL)) {
    throw new TypeError('A worker entry must be a string or a URL.');
  }
  const { workerOptions, rpc } = options;
  if (
    workerOptions !== undefined &&
    typeof workerOptions !== 'function' &&
    (typeof workerOptions !== 'object' || workerOptions === null)
  ) {
    throw new TypeError(
      'workerOptions must be an object or a function returning one.',
    );
  }
  if (typeof workerOptions === 'object' && workerOptions.transferList) {
    // The first execution detaches transferred values; the next would fail.
    throw new TypeError(
      'Static workerOptions must not have a transferList: pass a function that creates workerData and transferList for each execution.',
    );
  }
  if (options.type === 'job') {
    assertJobName(options.name);
    return createJobClass<JobWorkerTaskInput>(
      options.name,
      {
        entry,
        workerOptions,
        abortTimeout,
        rpc,
      } as Execution<JobWorkerTaskInput>,
      (input) => input,
    );
  }
  if (options.type === 'schedule') {
    return createScheduleJob<ScheduleWorkerTaskInput>(
      options,
      {
        entry,
        workerOptions,
        abortTimeout,
        rpc,
      } as Execution<ScheduleWorkerTaskInput>,
      (input) => input,
    );
  }
  throw new TypeError('createWorker() needs type "job" or "schedule".');
}

async function createModuleWorker(
  entry: WorkerEntry,
  options: (ModuleWorkerSettings & { readonly rpc?: WorkerRpc }) | undefined,
): Promise<JobClass | ScheduleJob> {
  if (options !== undefined && (typeof options !== 'object' || !options)) {
    throw new TypeError('createWorker() options must be an object.');
  }
  if (options && 'mode' in options && options.mode !== undefined) {
    throw new TypeError('createWorker() mode must be "native" when set.');
  }
  const abortTimeout = abortTimeoutOf(options);
  const module = moduleSpecifier(entry);
  const exportName = options?.exportName ?? 'default';
  if (typeof exportName !== 'string' || !exportName) {
    throw new TypeError('exportName must be a non-empty string.');
  }
  // Loading reads the declaration only; nothing executes and no worker starts.
  const exports = (await import(module)) as Record<string, unknown>;
  if (!Object.hasOwn(exports, exportName)) {
    throw new TypeError(
      `The worker module ${module} has no export named "${exportName}".`,
    );
  }
  const exported = exports[exportName];
  const execution: Execution<ModuleTask> = {
    entry: moduleEntry,
    abortTimeout,
    rpc: options?.rpc,
  };
  const toTask = (input: WorkerTaskInput): ModuleTask => ({
    module,
    exportName,
    input,
  });

  if (typeof exported === 'function') {
    // `execute` may be an instance field, so the class is recognized by its
    // base rather than by its prototype's methods.
    if (!isWorkerJobClass(exported)) {
      throw new TypeError(
        `The export "${exportName}" of ${module} must be a WorkerJob subclass or a WorkerScheduleJob object.`,
      );
    }
    // An inherited name is not an identity, as for registerJob().
    const jobName: unknown = Object.hasOwn(exported, 'jobName')
      ? (exported as { jobName?: unknown }).jobName
      : undefined;
    assertJobName(jobName);
    return createJobClass(jobName, execution, toTask);
  }
  if (
    typeof exported !== 'object' ||
    exported === null ||
    typeof (exported as { execute?: unknown }).execute !== 'function'
  ) {
    throw new TypeError(
      `The export "${exportName}" of ${module} must be a WorkerJob subclass or a WorkerScheduleJob object.`,
    );
  }
  const {
    name,
    options: scheduleOptions,
    payload,
  } = exported as WorkerScheduleJob;
  return createScheduleJob(
    { name, options: scheduleOptions, payload },
    execution,
    toTask,
  );
}

/** A path or URL the main thread and the worker both import the same way. */
function moduleSpecifier(entry: WorkerEntry): string {
  if (entry instanceof URL) return entry.href;
  if (typeof entry !== 'string' || !entry) {
    throw new TypeError('A worker module must be a path or a URL.');
  }
  if (/^[a-z][a-z\d+.-]*:/iu.test(entry) && !path.isAbsolute(entry)) {
    return new URL(entry).href;
  }
  return pathToFileURL(path.resolve(entry)).href;
}

function createJobClass<TTask>(
  jobName: string,
  execution: Execution<TTask>,
  toTask: (input: JobWorkerTaskInput) => TTask,
): JobClass {
  class WorkerJobProxy extends Job {
    public async execute(context: JobExecutionContext): Promise<void> {
      const outcome = await execute(
        execution,
        toTask({
          kind: 'job',
          payload: this.payload,
          jobId: context.jobId,
          jobName: context.jobName,
          enqueuedAt: context.enqueuedAt,
          runAt: context.runAt,
          attempt: context.attempt,
        }),
        context.signal,
        context.reportProgress,
      );
      if (outcome.status === 'interrupted') throw new JobInterruptedError();
      if (outcome.status === 'failed') throw outcome.error;
    }
  }
  // An own, read-only identity, as registerJob() requires of every class.
  Object.defineProperty(WorkerJobProxy, 'jobName', {
    value: jobName,
    enumerable: true,
  });
  return WorkerJobProxy as unknown as JobClass;
}

function createScheduleJob<TTask>(
  declaration: Pick<ScheduleJob, 'name' | 'options' | 'payload'>,
  execution: Execution<TTask>,
  toTask: (input: ScheduleWorkerTaskInput) => TTask,
): ScheduleJob {
  const job: ScheduleJob = {
    name: declaration.name,
    options: declaration.options,
    payload: declaration.payload,
    async execute(context: ScheduleExecutionContext): Promise<void> {
      const outcome = await execute(
        execution,
        toTask({
          kind: 'schedule',
          payload: this.payload,
          jobId: context.jobId,
          jobName: this.name,
          scheduledAt: context.scheduledAt,
          runAt: context.runAt,
          ...(context.nextRunAt ? { nextRunAt: context.nextRunAt } : {}),
        }),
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

// The message @nocobase/worker-thread fails an execution with when the
// thread exits before answering; it carries no other distinguishing field.
const EXIT_WITHOUT_RESULT =
  /^The worker exited with code -?\d+ before reporting a result\.$/u;

/**
 * Runs one execution in its own worker and settles once that worker has
 * exited. Reports received before the result are stored first, unless an
 * abort ends the wait, so none reaches subscribers after the attempt settles.
 */
async function execute<TTask>(
  { entry, workerOptions, abortTimeout, rpc }: Execution<TTask>,
  task: TTask,
  signal: AbortSignal,
  reportProgress: ((progress: number) => Promise<void>) | undefined,
): Promise<WorkerOutcome> {
  let stored: Promise<void> = Promise.resolve();
  const outcome = await runWorker<TTask, unknown, unknown>({
    entry,
    task,
    workerOptions,
    abortTimeout,
    signal,
    rpc,
    onProgress: (progress) => {
      if (!reportProgress) {
        throw new TypeError('A schedule job has no progress to report.');
      }
      assertJobProgress(progress);
      // Reports are stored in the order the worker sent them.
      const write = stored.then(() => reportProgress(progress));
      stored = write.catch(() => {});
      return write;
    },
  });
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
  // After an external abort, a worker that exits on its own without a result
  // or rethrows a Jobs interruption stopped for the abort, as a terminated
  // one did. Business failures stay failures.
  if (
    outcome.status === 'failed' &&
    signal.aborted &&
    (outcome.error.name === 'JobInterruptedError' ||
      (outcome.error.name === 'Error' &&
        EXIT_WITHOUT_RESULT.test(outcome.error.message)))
  ) {
    return { status: 'interrupted' };
  }
  return outcome;
}
