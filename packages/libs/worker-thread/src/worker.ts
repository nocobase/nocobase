import { parentPort } from 'node:worker_threads';

import {
  WORKER_TASK_PROTOCOL,
  isErrorData,
  isProtocolMessage,
  isRequestId,
  toError,
  toErrorData,
  type WorkerResultMessage,
} from './protocol.ts';

export { WORKER_TASK_PROTOCOL } from './protocol.ts';
export type {
  WorkerControlMessage,
  WorkerErrorData,
  WorkerResultMessage,
} from './protocol.ts';

export interface WorkerTaskContext<TRequest = unknown, TResponse = unknown> {
  readonly signal: AbortSignal;
  readonly request: (request: TRequest) => Promise<TResponse>;
}

export type WorkerTaskHandler<
  TTask = unknown,
  TResult = unknown,
  TRequest = unknown,
  TResponse = unknown,
> = (
  task: TTask,
  context: WorkerTaskContext<TRequest, TResponse>,
) => TResult | Promise<TResult>;

/** Serve the single task sent to this thread. Call once at the top level of the entry. */
export function serveWorkerTask<
  TTask = unknown,
  TResult = unknown,
  TRequest = unknown,
  TResponse = unknown,
>(handler: WorkerTaskHandler<TTask, TResult, TRequest, TResponse>): void {
  const port = parentPort;
  if (!port) throw new Error('serveWorkerTask() must run in a worker thread.');

  const controller = new AbortController();
  const pending = new Map<
    number,
    {
      resolve: (value: TResponse) => void;
      reject: (error: unknown) => void;
    }
  >();
  let started = false;
  let finished = false;
  let nextId = 0;

  const send = (message: WorkerResultMessage<TResult, TRequest>): void => {
    port.postMessage(message);
  };

  const request = (payload: TRequest): Promise<TResponse> => {
    const response = new Promise<TResponse>((resolve, reject) => {
      if (finished) {
        reject(new Error('The worker task has finished.'));
        return;
      }
      controller.signal.throwIfAborted();
      const id = ++nextId;
      send({
        protocol: WORKER_TASK_PROTOCOL,
        type: 'request',
        id,
        request: payload,
      });
      pending.set(id, { resolve, reject });
    });
    // Fire-and-forget requests must not crash the worker when they are rejected.
    void response.catch(() => {});
    return response;
  };

  const rejectPending = (reason: unknown): void => {
    for (const reply of pending.values()) reply.reject(reason);
    pending.clear();
  };

  const execute = async (task: TTask): Promise<void> => {
    const { signal } = controller;
    try {
      const value = await handler(task, { signal, request });
      send({ protocol: WORKER_TASK_PROTOCOL, type: 'done', value });
    } catch (error) {
      const interrupted =
        signal.aborted &&
        (error === signal.reason ||
          (error instanceof Error &&
            error.name === 'AbortError' &&
            error.cause === signal.reason));
      send({
        protocol: WORKER_TASK_PROTOCOL,
        type: 'fail',
        error: toErrorData(error),
        interrupted,
      });
    } finally {
      finished = true;
      port.off('message', receive);
      rejectPending(new Error('The worker task has finished.'));
    }
  };

  const receive = (message: unknown): void => {
    if (!isProtocolMessage(message)) return;
    if (message.type === 'run' && !started && 'task' in message) {
      started = true;
      void execute(message.task as TTask);
    } else if (message.type === 'abort') {
      controller.abort(
        new DOMException('The worker task was aborted.', 'AbortError'),
      );
      rejectPending(controller.signal.reason);
    } else if (message.type === 'response' && isRequestId(message.id)) {
      const reply = pending.get(message.id);
      if (!reply) return;
      pending.delete(message.id);
      if (isErrorData(message.error) && !('value' in message)) {
        reply.reject(toError(message.error));
      } else if ('value' in message && !('error' in message)) {
        reply.resolve(message.value as TResponse);
      } else {
        reply.reject(
          new TypeError('The host sent an invalid worker response.'),
        );
      }
    }
  };

  port.on('message', receive);
}
