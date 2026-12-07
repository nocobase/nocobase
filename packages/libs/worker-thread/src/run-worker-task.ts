import { addAbortListener } from 'node:events';
import { Worker, type WorkerOptions } from 'node:worker_threads';

import {
  WORKER_TASK_PROTOCOL,
  isErrorData,
  isProtocolMessage,
  isRequestId,
  toError,
  toErrorData,
  type WorkerControlMessage,
} from './protocol.ts';

export type WorkerEntry = string | URL;
export type WorkerOptionsInput<TTask> =
  WorkerOptions | ((task: TTask) => WorkerOptions);

export interface RunWorkerTaskOptions<
  TTask,
  TRequest = unknown,
  TResponse = unknown,
> {
  readonly entry: WorkerEntry;
  readonly task: TTask;
  readonly workerOptions?: WorkerOptionsInput<TTask>;
  readonly signal?: AbortSignal;
  /** Milliseconds before termination after abort. Defaults to 5000. */
  readonly abortTimeout?: number;
  readonly onRequest?: (request: TRequest) => TResponse | Promise<TResponse>;
}

export type WorkerTaskOutcome<TResult = unknown> =
  | { readonly status: 'done'; readonly value: TResult }
  | { readonly status: 'failed'; readonly error: Error }
  | { readonly status: 'interrupted' };

/** The worker exited without reporting a result. */
export class WorkerExitError extends Error {
  public readonly exitCode: number;

  public constructor(exitCode: number) {
    super(`The worker exited with code ${exitCode} before reporting a result.`);
    this.name = 'WorkerExitError';
    this.exitCode = exitCode;
  }
}

/** Starts one Worker and resolves after its exit. */
export async function runWorkerTask<
  TTask,
  TResult = unknown,
  TRequest = unknown,
  TResponse = unknown,
>({
  entry,
  task,
  workerOptions,
  signal,
  abortTimeout = 5_000,
  onRequest,
}: RunWorkerTaskOptions<TTask, TRequest, TResponse>): Promise<
  WorkerTaskOutcome<TResult>
> {
  if (signal?.aborted) return { status: 'interrupted' };

  let worker: Worker;
  try {
    if (
      !Number.isInteger(abortTimeout) ||
      abortTimeout < 0 ||
      abortTimeout > 2_147_483_647
    ) {
      throw new RangeError(
        'abortTimeout must be an integer between 0 and 2147483647 milliseconds.',
      );
    }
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
    return {
      status: 'failed',
      error: error instanceof Error ? error : toError(toErrorData(error)),
    };
  }

  return new Promise((resolve) => {
    let outcome: WorkerTaskOutcome<TResult> | undefined;
    let timer: NodeJS.Timeout | undefined;

    const settle = (result: WorkerTaskOutcome<TResult>): void => {
      if (outcome) return;
      outcome = result;
      // A result can leave open handles. The exit event remains the completion boundary.
      void worker.terminate();
    };

    const fail = (error: unknown): void =>
      settle({
        status: 'failed',
        error: error instanceof Error ? error : toError(toErrorData(error)),
      });

    const reply = async (id: number, request: TRequest): Promise<void> => {
      try {
        if (!onRequest)
          throw new Error('This worker task does not handle requests.');
        const value = await onRequest(request);
        if (!outcome) {
          worker.postMessage({
            protocol: WORKER_TASK_PROTOCOL,
            type: 'response',
            id,
            value,
          } satisfies WorkerControlMessage);
        }
      } catch (error) {
        if (!outcome) {
          worker.postMessage({
            protocol: WORKER_TASK_PROTOCOL,
            type: 'response',
            id,
            error: toErrorData(error),
          } satisfies WorkerControlMessage);
        }
      }
    };

    const receive = (message: unknown): void => {
      if (outcome || !isProtocolMessage(message)) return;
      if (message.type === 'done' && 'value' in message) {
        settle({ status: 'done', value: message.value as TResult });
      } else if (
        message.type === 'fail' &&
        isErrorData(message.error) &&
        (message.interrupted === undefined ||
          typeof message.interrupted === 'boolean')
      ) {
        if (message.interrupted === true && signal?.aborted) {
          settle({ status: 'interrupted' });
        } else {
          fail(toError(message.error));
        }
      } else if (
        message.type === 'request' &&
        isRequestId(message.id) &&
        'request' in message
      ) {
        void reply(message.id, message.request as TRequest).catch(fail);
      } else {
        fail(new TypeError('The worker sent an invalid protocol message.'));
      }
    };

    const abort = (): void => {
      if (outcome) return;
      if (abortTimeout === 0) {
        settle({ status: 'interrupted' });
        return;
      }
      timer = setTimeout(() => settle({ status: 'interrupted' }), abortTimeout);
      worker.postMessage({
        protocol: WORKER_TASK_PROTOCOL,
        type: 'abort',
      } satisfies WorkerControlMessage);
    };

    const subscription = signal && addAbortListener(signal, abort);
    worker.on('message', receive);
    worker.on('error', fail);
    worker.on('messageerror', fail);
    worker.once('exit', (code) => {
      if (timer) clearTimeout(timer);
      subscription?.[Symbol.dispose]();
      worker.off('message', receive);
      worker.off('error', fail);
      worker.off('messageerror', fail);
      outcome ??= { status: 'failed', error: new WorkerExitError(code) };
      resolve(outcome);
    });

    try {
      worker.postMessage({
        protocol: WORKER_TASK_PROTOCOL,
        type: 'run',
        task,
      } satisfies WorkerControlMessage<TTask>);
    } catch (error) {
      fail(
        new Error('The worker could not receive its task.', { cause: error }),
      );
    }
  });
}
