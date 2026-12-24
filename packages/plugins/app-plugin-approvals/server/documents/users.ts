/** People as the pages show them: an id and a display name (`ApprovalUserRef`, api.md section 3). */
import type { DatabaseConnection } from '@nocobase/db';

import { USER_COLLECTION } from '../../shared/names.js';

import type { ApprovalUserRef } from '../../shared/views.js';

export type { ApprovalUserRef };

interface UserRow {
  readonly id: string | number;
  readonly nickname?: string | null;
  readonly name?: string | null;
  readonly username?: string | null;
}

/** The name a person is shown by. The built-in users collection has no `nickname`; an extended one may. */
export function displayName(user: Readonly<Record<string, unknown>>): string {
  const row = user as unknown as UserRow;
  return row.nickname || row.name || row.username || String(row.id);
}

/** Display names by id; a person no longer in the users collection keeps their id as the name. */
export async function userRefs(
  db: DatabaseConnection,
  ids: Iterable<string | null | undefined>,
): Promise<Map<string, ApprovalUserRef>> {
  const wanted = [
    ...new Set(
      [...ids].filter(
        (id): id is string => typeof id === 'string' && id !== '',
      ),
    ),
  ];
  const refs = new Map<string, ApprovalUserRef>();
  for (let start = 0; start < wanted.length; start += 200) {
    const chunk = wanted.slice(start, start + 200);
    const rows = await db.repository<UserRow>(USER_COLLECTION).findMany({
      filter: (f) => f.or(chunk.map((id) => f.string('id').eq(id))),
    });
    for (const row of rows) {
      const id = String(row.id);
      refs.set(id, { id, nickname: displayName({ ...row }) });
    }
  }
  for (const id of wanted)
    if (!refs.has(id)) refs.set(id, { id, nickname: id });
  return refs;
}
