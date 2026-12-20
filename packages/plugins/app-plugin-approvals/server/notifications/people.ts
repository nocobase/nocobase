import type { DatabaseConnection } from '@nocobase/db';
import { USER_COLLECTION } from '../../shared/names.js';

export interface NoticePerson {
  readonly id: string;
  readonly nickname?: string;
  readonly username?: string;
  readonly email?: string;
}

/** Snapshot before filtering the person's attributes for each recipient. */
export async function noticePerson(
  db: DatabaseConnection,
  id: string | null | undefined,
): Promise<NoticePerson | undefined> {
  if (!id) return undefined;
  const row = await db
    .repository<Record<string, unknown>>(USER_COLLECTION)
    .findOne({ filter: { id } });
  if (!row) return undefined;
  const nickname = row['nickname'] || row['name'] || row['username'];
  return {
    id,
    ...(typeof nickname === 'string' ? { nickname } : {}),
    ...(typeof row['username'] === 'string'
      ? { username: row['username'] }
      : {}),
    ...(typeof row['email'] === 'string' ? { email: row['email'] } : {}),
  };
}
