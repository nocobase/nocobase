export const WORKER_TASK_PROTOCOL = 'nocobase.worker-task/1';

export interface WorkerErrorData {
  readonly name: string;
  readonly message: string;
  readonly stack?: string;
}

export type WorkerControlMessage<TTask = unknown> = {
  readonly protocol: typeof WORKER_TASK_PROTOCOL;
} & (
  | { readonly type: 'run'; readonly task: TTask }
  | { readonly type: 'abort' }
  | { readonly type: 'response'; readonly id: number; readonly value: unknown }
  | {
      readonly type: 'response';
      readonly id: number;
      readonly error: WorkerErrorData;
    }
);

export type WorkerResultMessage<TResult = unknown, TRequest = unknown> = {
  readonly protocol: typeof WORKER_TASK_PROTOCOL;
} & (
  | { readonly type: 'done'; readonly value: TResult }
  | {
      readonly type: 'fail';
      readonly error: WorkerErrorData;
      readonly interrupted?: boolean;
    }
  | {
      readonly type: 'request';
      readonly id: number;
      readonly request: TRequest;
    }
);

export function isProtocolMessage(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'protocol' in value &&
    value.protocol === WORKER_TASK_PROTOCOL
  );
}

export function isRequestId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function isErrorData(value: unknown): value is WorkerErrorData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'message' in value &&
    typeof value.message === 'string' &&
    (!('stack' in value) ||
      value.stack === undefined ||
      typeof value.stack === 'string')
  );
}

export function toErrorData(value: unknown): WorkerErrorData {
  try {
    if (isErrorData(value)) {
      const { name, message, stack } = value;
      return { name, message, stack };
    }
    return { name: 'Error', message: String(value) };
  } catch {
    return {
      name: 'Error',
      message: 'The thrown value could not be serialized.',
    };
  }
}

export function toError(data: WorkerErrorData): Error {
  const error = new Error(data.message);
  error.name = data.name;
  if (data.stack !== undefined) error.stack = data.stack;
  return error;
}
