import { addAbortListener } from 'node:events';
import { Worker, type WorkerOptions } from 'node:worker_threads';

import {
  asError,
  connect,
  validateTimeout,
  type HostMethods,
  type WorkerMethods,
  type WorkerResult,
} from './protocol.ts';
import { callHost, type WorkerRpc } from './rpc.ts';

export type WorkerEntry = string | URL;
export type WorkerOptionsInput<TTask> =
  WorkerOptions | ((task: TTask) => WorkerOptions);

export interface RunWorkerOptions<TTask, TProgress = unknown> {
  readonly entry: WorkerEntry;
  readonly task: TTask;
  readonly workerOptions?: WorkerOptionsInput<TTask>;
  readonly signal?: AbortSignal;
  /** Milliseconds before forced termination after abort. Defaults to 5000. */
  readonly abortTimeout?: number;
  /** Milliseconds to wait for defineWorker to answer. Defaults to 30000. */
  readonly startupTimeout?: number;
  /** Milliseconds to wait for the task after startup. By default there is no task deadline. */
  readonly taskTimeout?: number;
  readonly rpc?: WorkerRpc;
  readonly onProgress?: (progress: TProgress) => void | Promise<void>;
}

export type WorkerOutcome<TResult = unknown> =
  WorkerResult<TResult> | { readonly status: 'failed'; readonly error: Error };

/** Starts one Worker and resolves after its exit. */
export async function runWorker<TTask, TResult = unknown, TProgress = unknown>({
  entry,
  task,
  workerOptions,
  signal,
  abortTimeout = 5_000,
  startupTimeout = 30_000,
  taskTimeout,
  rpc,
  onProgress,
}: RunWorkerOptions<TTask, TProgress>): Promise<WorkerOutcome<TResult>> {
  if (signal?.aborted) return { status: 'interrupted' };

  let worker: Worker;
  try {
    validateTimeout('abortTimeout', abortTimeout, 0);
    validateTimeout('startupTimeout', startupTimeout, 1);
    if (taskTimeout !== undefined)
      validateTimeout('taskTimeout', taskTimeout, 1);
    if (
      typeof workerOptions !== 'function' &&
      workerOptions?.transferList !== undefined
    ) {
      throw new TypeError(
        'Use a workerOptions function to supply a fresh transferList for each execution.',
      );
    }
    const options =
      typeof workerOptions === 'function' ? workerOptions(task) : workerOptions;
    if (signal?.aborted) return { status: 'interrupted' };
    worker = new Worker(entry, options);
  } catch (error) {
    return { status: 'failed', error: asError(error) };
  }

  return new Promise((resolve) => {
    let outcome: WorkerOutcome<TResult> | undefined;
    let deadline: NodeJS.Timeout | undefined;
    let abortTimer: NodeJS.Timeout | undefined;
    let connection:
      | ReturnType<
          typeof connect<WorkerMethods<TTask, TResult>, HostMethods<TProgress>>
        >
      | undefined;
    let subscription: ReturnType<typeof addAbortListener> | undefined;

    const settle = (result: WorkerOutcome<TResult>): void => {
      if (outcome) return;
      outcome = result;
      connection?.$close();
      // Release open handles even if the entry keeps its event loop alive.
      void worker.terminate().catch((error: unknown) => {
        outcome = { status: 'failed', error: asError(error) };
      });
    };

    const fail = (error: unknown): void =>
      settle({ status: 'failed', error: asError(error) });
    const interrupt = (): void => settle({ status: 'interrupted' });
    const methods: HostMethods<TProgress> = {
      'host:call': (path, args) => callHost(rpc, path, args),
      'progress:report': (progress) => onProgress?.(progress),
    };

    worker.on('error', fail);
    worker.on('messageerror', fail);
    worker.once('exit', (code) => {
      clearTimeout(deadline);
      clearTimeout(abortTimer);
      subscription?.[Symbol.dispose]();
      worker.off('error', fail);
      worker.off('messageerror', fail);
      connection?.$close();
      resolve(
        outcome ?? {
          status: 'failed',
          error: new Error(
            `The worker exited with code ${code} before reporting a result.`,
          ),
        },
      );
    });

    try {
      const client = connect<
        WorkerMethods<TTask, TResult>,
        HostMethods<TProgress>
      >(worker, methods, -1, fail);
      connection = client;
      if (signal) {
        subscription = addAbortListener(signal, () => {
          if (outcome) return;
          if (abortTimeout === 0) {
            interrupt();
            return;
          }
          abortTimer = setTimeout(interrupt, abortTimeout);
          void client.$callEvent('cancel:abort').catch(fail);
        });
      }

      deadline = setTimeout(() => {
        if (signal?.aborted) return; // The cancellation grace period owns this deadline.
        fail(new Error('The worker did not complete its startup handshake.'));
      }, startupTimeout);

      void client
        .$call('task:ready')
        .then(async () => {
          clearTimeout(deadline);
          if (outcome) return;
          if (signal?.aborted) {
            interrupt();
            return;
          }
          if (taskTimeout !== undefined) {
            deadline = setTimeout(() => {
              if (!signal?.aborted)
                fail(new Error('The worker task timed out.'));
            }, taskTimeout);
          }
          const result = await client.$call('task:run', task);
          if (
            (result?.status === 'done' && 'value' in result) ||
            (result?.status === 'interrupted' && signal?.aborted)
          ) {
            settle(result);
          } else {
            fail(new Error('The worker returned an invalid task result.'));
          }
        })
        .catch(fail);
    } catch (error) {
      fail(error);
    }
  });
}
