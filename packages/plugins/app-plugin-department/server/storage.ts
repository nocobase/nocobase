import { randomUUID, createHash } from 'node:crypto';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import {
  computeScopeEntries,
  type NodeRow,
  type ScopeEntry,
} from '../shared/rules.js';
import type { AssignmentInput, DirectoryDraft } from './tokens.js';

export interface Assignment extends Omit<AssignmentInput, 'startedAt'> {
  id: string;
  userId: string;
  startedAt: Date | string;
}
const pad = (value: number, length = 2) => String(value).padStart(length, '0');
/** The day a stored start falls on, `YYYY-MM-DD` in the server's time zone, with a four-digit year before 1000 too. */
export function startDay(value: Date | string): string {
  const date = new Date(value);
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
/**
 * The first instant of a `YYYY-MM-DD` day in the server's time zone. `setFullYear` takes the year as written, where the
 * `Date` constructor would read 0–99 as 1900–1999. A day the server's time zone skips is refused.
 */
function dayStart(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  const start = new Date(0);
  start.setFullYear(year, month - 1, date);
  start.setHours(0, 0, 0, 0);
  // A day the time zone skips would land on the next one; refuse it instead of storing another day.
  if (startDay(start) !== day) fail('INVALID_INPUT', { startedAt: day });
  return start;
}
export interface JobTitle {
  id: string;
  name: string;
  enabled: boolean;
}
export type Person = {
  id: string;
  name: string;
  username: string;
  disabledAt: Date | null;
  departmentId: string | null;
};
export function fail(
  reason: string,
  metadata: Record<string, unknown> = {},
): never {
  throw new ApiError({
    reason,
    domain: 'department',
    message: reason.replaceAll('_', ' ').toLowerCase(),
    metadata,
    status:
      reason === 'NOT_FOUND'
        ? 'NOT_FOUND'
        : reason.endsWith('_TAKEN')
          ? 'ALREADY_EXISTS'
          : ['LOCK_TIMEOUT', 'MEMBERS_CHANGED'].includes(reason)
            ? 'ABORTED'
            : reason === 'INVALID_INPUT'
              ? 'INVALID_ARGUMENT'
              : 'FAILED_PRECONDITION',
    ...(reason === 'BODY_TOO_LARGE' ? { httpStatus: 413 as const } : {}),
  });
}
export function batches<T>(rows: T[], size = 900): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < rows.length; i += size)
    groups.push(rows.slice(i, i + size));
  return groups;
}
// The query builder handles table naming and temporal fields but has no CASE expression.
// The only identifiers in the expression are id and sort, unchanged by snake casing.
export async function batchValues<T extends { id: string }>(
  db: DatabaseConnection,
  rows: T[],
): Promise<(field: keyof T) => unknown> {
  const client = await db.client<{
    raw(sql: string, bindings: unknown[]): unknown;
  }>();
  return (field) => {
    const first = rows[0][field];
    if (rows.every((row) => row[field] === first)) return first;
    // PostgreSQL infers the integer parameter type from the fallback column.
    const fallback = field === 'sort' ? ' else ??' : '';
    const bindings: unknown[] = ['id'];
    for (const row of rows) bindings.push(row.id, row[field]);
    if (fallback) bindings.push('sort');
    return client.raw(
      `case ??${' when ? then ?'.repeat(rows.length)}${fallback} end`,
      bindings,
    );
  };
}
export function version(rows: Assignment[]): string {
  return createHash('sha256')
    .update(
      rows
        .map((r) => r.id)
        .sort()
        .join(','),
    )
    .digest('hex')
    .slice(0, 16);
}
export async function readTree(
  db: DatabaseConnection,
): Promise<Map<string, NodeRow>> {
  const list = await db.repository<NodeRow>('departments').findMany();
  return new Map(list.map((r) => [r.id, r]));
}
export function ancestors(tree: Map<string, NodeRow>, id: string): string[] {
  return ancestorPath(tree, id) ?? fail('DEPARTMENT_PARENT_INVALID');
}
export function ancestorPath(
  tree: Map<string, NodeRow>,
  id: string,
): string[] | undefined {
  const path: string[] = [],
    seen = new Set([id]);
  let parent = tree.get(id)?.parentId;
  while (parent) {
    const row = tree.get(parent);
    if (!row || row.deletedAt || seen.has(parent)) return undefined;
    seen.add(parent);
    path.push(parent);
    parent = row.parentId;
  }
  return path.reverse();
}
export async function current(
  db: DatabaseConnection,
  filter: { departmentId?: string; isLeader?: boolean } = {},
): Promise<Assignment[]> {
  let query = db.query
    .selectFrom('departmentAssignments')
    .selectAll()
    .where('endedAt', 'is', null);
  if (filter.isLeader) query = query.where('isLeader', '=', true);
  if (filter.departmentId)
    query = query.where('departmentId', '=', filter.departmentId);
  const rows = await query.execute<Assignment>();
  return rows.map((r) => ({
    ...r,
    isPrimary: !!r.isPrimary,
    isLeader: !!r.isLeader,
  }));
}
export async function persons(
  db: DatabaseConnection,
  ids: string[],
): Promise<Person[]> {
  const rows: Person[] = [];
  for (const batch of batches(ids))
    rows.push(
      ...(await db.query
        .selectFrom<Person & { kind: string; deletedAt: Date | null }>('user')
        .select(['id', 'name', 'username', 'disabledAt', 'departmentId'])
        .where('kind', '=', 'person')
        .where('deletedAt', 'is', null)
        .where('id', 'in', batch)
        .execute<Person>()),
    );
  return rows;
}
export async function saveScope(
  db: DatabaseConnection,
  tree: Map<string, NodeRow>,
  changed: Set<string>,
): Promise<void> {
  // Include both descendants and reverse transfer chains.
  const children = new Map<string, string[]>();
  for (const row of tree.values()) {
    const parent = row.deletedAt ? row.recordsTransferredToId : row.parentId;
    if (!parent) continue;
    const ids = children.get(parent) ?? [];
    ids.push(row.id);
    children.set(parent, ids);
  }
  for (const id of changed)
    for (const child of children.get(id) ?? []) changed.add(child);
  const key = (r: ScopeEntry) =>
    JSON.stringify([r.departmentId, r.ancestorId, r.mode]);
  for (const ids of batches([...changed])) {
    const old = await db.query
      .selectFrom<ScopeEntry & { id: string } & Record<string, unknown>>(
        'departmentScopeEntries',
      )
      .selectAll()
      .where('departmentId', 'in', ids)
      .execute<ScopeEntry & { id: string }>();
    const next = new Map(
      computeScopeEntries(tree, ids).map((r) => [key(r), r]),
    );
    const remove = old.filter((row) => !next.delete(key(row))).map((r) => r.id);
    for (const batch of batches(remove))
      await db.query
        .deleteFrom('departmentScopeEntries')
        .where('id', 'in', batch)
        .execute();
    for (const batch of batches([...next.values()], 200))
      await db.query
        .insertInto('departmentScopeEntries')
        .values(batch.map((r) => ({ ...r, id: randomUUID() })))
        .execute();
  }
}
export function group(rows: Assignment[]): Map<string, Assignment[]> {
  const byUser = new Map<string, Assignment[]>();
  for (const row of rows) {
    const list = byUser.get(row.userId) ?? [];
    list.push(row);
    byUser.set(row.userId, list);
  }
  return byUser;
}
export async function saveAssignments(
  db: DatabaseConnection,
  old: Map<string, Assignment[]>,
  draft: DirectoryDraft,
  now: Date,
): Promise<Set<string>> {
  const changed = new Set<string>(),
    end: string[] = [],
    insert: Assignment[] = [];
  const updates = new Map<
    string,
    {
      values: Pick<AssignmentInput, 'isPrimary' | 'isLeader'> & {
        startedAt?: Date;
      };
      rows: { id: string; jobTitleId: string | null }[];
    }
  >();
  for (const userId of new Set([...old.keys(), ...draft.assignments.keys()])) {
    const previous = new Map(old.get(userId)?.map((r) => [r.departmentId, r]));
    for (const row of draft.assignments.get(userId) ?? []) {
      const { departmentId, isLeader, isPrimary, jobTitleId } = row;
      const prior = previous.get(departmentId);
      previous.delete(departmentId);
      // A start is compared and written by day; an existing assignment without one keeps its stored start.
      const restart =
        prior && row.startedAt && row.startedAt !== startDay(prior.startedAt)
          ? dayStart(row.startedAt)
          : undefined;
      if (
        prior &&
        !restart &&
        prior.isLeader === isLeader &&
        prior.isPrimary === isPrimary &&
        prior.jobTitleId === jobTitleId
      )
        continue;
      changed.add(userId);
      const values = { departmentId, isLeader, isPrimary, jobTitleId };
      if (!prior)
        insert.push({
          ...values,
          userId,
          id: randomUUID(),
          startedAt: row.startedAt ? dayStart(row.startedAt) : now,
        });
      else {
        // The existing row is already in this department. Group across departments
        // and keep boolean and date encoding in the database adapter.
        const k = JSON.stringify([isLeader, isPrimary, restart]);
        const update = updates.get(k) ?? {
          values: {
            isLeader,
            isPrimary,
            ...(restart && { startedAt: restart }),
          },
          rows: [],
        };
        update.rows.push({ id: prior.id, jobTitleId });
        updates.set(k, update);
      }
    }
    for (const r of previous.values()) {
      end.push(r.id);
      changed.add(userId);
    }
  }
  for (const batch of batches(end))
    await db.query
      .updateTable('departmentAssignments')
      .set({ endedAt: now, isPrimary: false, isLeader: false, updatedAt: now })
      .where('id', 'in', batch)
      .execute();
  for (const { values, rows } of updates.values()) {
    // One binding per id for a uniform title, three per id when titles differ.
    const uniform = rows.every((row) => row.jobTitleId === rows[0].jobTitleId);
    for (const batch of batches(rows, uniform ? 900 : 330)) {
      const value = await batchValues(db, batch);
      await db.query
        .updateTable('departmentAssignments')
        .set({ ...values, jobTitleId: value('jobTitleId'), updatedAt: now })
        .where(
          'id',
          'in',
          batch.map((row) => row.id),
        )
        .execute();
    }
  }
  for (const batch of batches(insert, 90))
    await db.query
      .insertInto('departmentAssignments')
      .values(batch.map((r) => ({ ...r, createdAt: now, updatedAt: now })))
      .execute();
  return changed;
}
