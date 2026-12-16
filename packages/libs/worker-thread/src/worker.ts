import { parentPort } from 'node:worker_threads';

import {
  asError,
  connect,
  validateTimeout,
  type HostMethods,
  type WorkerMethods,
} from './protocol.ts';
import { createHostProxy, type RemoteApi } from './rpc.ts';

export type { RemoteApi } from './rpc.ts';

export interface WorkerContext<THost = object, TProgress = unknown> {
  readonly signal: AbortSignal;
  readonly host: RemoteApi<THost>;
  readonly reportProgress: (progress: TProgress) => Promise<void>;
}

export type WorkerHandler<
  TTask,
  TResult,
  THost = object,
  TProgress = unknown,
> = (
  task: TTask,
  context: WorkerContext<THost, TProgress>,
) => TResult | Promise<TResult>;

export interface DefineWorkerOptions {
  /** Milliseconds to wait for each host method or progress response. Defaults to 30000. */
  readonly rpcTimeout?: number;
}

let installed = false;

/** Install the single task handler at the top level of a Worker entry. */
export function defineWorker<
  TTask = unknown,
  TResult = unknown,
  THost = object,
  TProgress = unknown,
>(
  handler: WorkerHandler<TTask, TResult, THost, TProgress>,
  { rpcTimeout = 30_000 }: DefineWorkerOptions = {},
): void {
  if (!parentPort)
    throw new Error('defineWorker() must run in a worker thread.');
  if (installed)
    throw new Error('defineWorker() can only be called once per worker.');
  validateTimeout('rpcTimeout', rpcTimeout, 1);

  const controller = new AbortController();
  const { signal } = controller;
  const abortReason = new DOMException(
    'The worker task was aborted.',
    'AbortError',
  );
  let started = false;
  let finished = false;

  const observe = <T>(call: () => Promise<T>): Promise<T> => {
    const response = signal.aborted
      ? Promise.reject<T>(abortReason)
      : finished
        ? Promise.reject<T>(new Error('The worker task has finished.'))
        : call();
    // Callers can still await and handle the error. Ignoring the request is safe.
    void response.catch(() => {});
    return response;
  };

  const methods: WorkerMethods<TTask, TResult> = {
    'task:ready': () => {},
    'task:run': async (input) => {
      if (started) throw new Error('The worker task has already started.');
      started = true;
      try {
        signal.throwIfAborted();
        return { status: 'done', value: await handler(input, context) };
      } catch (error) {
        if (
          signal.aborted &&
          (error === signal.reason ||
            (error instanceof Error &&
              error.name === 'AbortError' &&
              error.cause === signal.reason))
        ) {
          return { status: 'interrupted' };
        }
        throw error;
      } finally {
        finished = true;
        void connection.$rejectPendingCalls();
      }
    },
    'cancel:abort': () => {
      controller.abort(abortReason);
      void connection.$rejectPendingCalls(({ reject }) => reject(abortReason));
    },
  };
  const connection = connect<
    HostMethods<TProgress>,
    WorkerMethods<TTask, TResult>
  >(parentPort, methods, rpcTimeout, (error) => {
    connection.$close();
    queueMicrotask(() => {
      throw asError(error);
    });
  });
  parentPort.once('close', () => connection.$close());

  const context: WorkerContext<THost, TProgress> = {
    signal,
    host: createHostProxy((path, args) =>
      observe(() => connection.$call('host:call', path, args)),
    ),
    reportProgress: (progress) =>
      observe(() => connection.$call('progress:report', progress)),
  };
  installed = true;
}

export interface ModuleWorkerTask<TInput> {
  /** A trusted module specifier. Use an absolute file URL for local files. */
  readonly module: string;
  readonly exportName?: string;
  readonly input: TInput;
}

export type ModuleWorkerAdapter<
  TInput,
  TResult,
  THost = object,
  TProgress = unknown,
> = (
  exported: unknown,
  input: TInput,
  context: WorkerContext<THost, TProgress>,
) => TResult | Promise<TResult>;

/** Load a task module and let the consumer interpret its export. */
export function defineModuleWorker<
  TInput = unknown,
  TResult = unknown,
  THost = object,
  TProgress = unknown,
>(
  adapter: ModuleWorkerAdapter<TInput, TResult, THost, TProgress>,
  options?: DefineWorkerOptions,
): void {
  defineWorker<ModuleWorkerTask<TInput>, TResult, THost, TProgress>(
    async (task, context) => {
      const { module, exportName = 'default', input } = task;
      const exports = (await import(module)) as Record<string, unknown>;
      context.signal.throwIfAborted();
      if (!Object.hasOwn(exports, exportName)) {
        throw new Error(
          `The worker module has no export named "${exportName}".`,
        );
      }
      return adapter(exports[exportName], input, context);
    },
    options,
  );
}
