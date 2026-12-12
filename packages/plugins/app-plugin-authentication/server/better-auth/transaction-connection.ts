import type { DatabaseConnection } from '@nocobase/db';
import { getCurrentAdapter, type DBTransactionAdapter } from 'better-auth';

const transactionConnections = new WeakMap<
  DBTransactionAdapter,
  DatabaseConnection
>();

/** Returns the active connection for the current Better Auth transaction callback, if any. */
export async function authTransactionConnection(): Promise<
  DatabaseConnection | undefined
> {
  // Without an active adapter, Better Auth returns its fallback unchanged.
  const adapter = await getCurrentAdapter(undefined!);
  return transactionConnections.get(adapter);
}

/**
 * Records that Better Auth's `adapter` writes through `connection`, a transaction, so that `authTransactionConnection()`
 * returns it while the adapter is the current one. Returns what removes the record.
 */
export function bindAuthTransactionConnection(
  adapter: DBTransactionAdapter,
  connection: DatabaseConnection,
): () => void {
  transactionConnections.set(adapter, connection);
  return () => {
    transactionConnections.delete(adapter);
  };
}
