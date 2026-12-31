import type { QueryAdapter } from '@nocobase/db';
import type { AccountRow } from './rows.js';
import { mailAccountRemoving } from '../services/errors.js';

/** Call inside the writing transaction. Serialize writes with account removal. */
export async function tryLockWritableAccount(
  query: QueryAdapter,
  accountId: string,
): Promise<boolean> {
  const result = await query
    .updateTable<AccountRow>('mailAccounts')
    .set({ id: accountId })
    .where('id', '=', accountId)
    .where('status', '!=', 'removing')
    .execute();
  return result.updatedCount === 1;
}
export async function lockWritableAccount(
  query: QueryAdapter,
  accountId: string,
): Promise<void> {
  if (!(await tryLockWritableAccount(query, accountId)))
    throw mailAccountRemoving();
}
