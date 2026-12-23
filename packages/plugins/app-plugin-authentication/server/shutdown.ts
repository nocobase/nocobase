export function settleShutdown(
  operations: readonly (() => void | Promise<void>)[],
  message: string,
): Promise<void> {
  const started = operations.map((operation) => {
    try {
      return Promise.resolve(operation());
    } catch (error) {
      return Promise.reject(asError(error));
    }
  });
  return Promise.allSettled(started).then((results) => {
    const failures: unknown[] = [];
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (failures.length) throw new AggregateError(failures, message);
  });
}

function asError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('Authentication shutdown operation failed.', {
        cause: value,
      });
}
