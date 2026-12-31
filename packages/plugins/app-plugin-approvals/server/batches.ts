/** Safe batch size below SQLite (999) and Oracle (1000) parameter limits. */
export const QUERY_BATCH_SIZE = 200;

export function chunked<T>(
  items: readonly T[],
  size: number = QUERY_BATCH_SIZE,
): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    result.push(items.slice(i, i + size));
  return result;
}
