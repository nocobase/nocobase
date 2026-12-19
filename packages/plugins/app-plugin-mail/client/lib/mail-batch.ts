/** How many single-message requests a batch action keeps in flight. */
const BATCH_CONCURRENCY = 4;

/** What a batch action did: each item either succeeded or failed, and the values the successful ones answered. */
export interface MailBatchResult<T, I = unknown> {
  readonly succeeded: number;
  readonly failed: number;
  readonly values: readonly T[];
  /** The items whose request succeeded. */
  readonly succeededItems: readonly I[];
}

/**
 * Runs one existing single-message request per item, a few at a time, and counts the outcomes; an item that cannot be
 * changed (`run` answers undefined) counts as failed without a request.
 */
export async function runMailBatch<I, T>(
  items: readonly I[],
  run: (item: I) => Promise<T> | undefined,
): Promise<MailBatchResult<T, I>> {
  const values: T[] = [];
  const succeededItems: I[] = [];
  let failed = 0;
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next++];
      const request = run(item);
      if (!request) {
        failed += 1;
        continue;
      }
      try {
        values.push(await request);
        succeededItems.push(item);
      } catch {
        failed += 1;
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(BATCH_CONCURRENCY, items.length) }, worker),
  );
  return { succeeded: values.length, failed, values, succeededItems };
}
