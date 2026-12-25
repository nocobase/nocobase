import type { DatabaseConnection } from '@nocobase/db';
import type {
  DepartmentPerson,
  DepartmentSummary,
  UserDepartment,
} from '../tokens.js';

export interface DepartmentRow {
  id: string;
  name: string;
  parentId: string | null;
  deletedAt: unknown;
}

// Keep portable IN lists below Oracle's per-expression limit.
export async function batches<T>(
  ids: readonly string[],
  read: (part: string[]) => Promise<T[]>,
): Promise<T[]> {
  const keys = [...new Set(ids)],
    rows: T[] = [];
  for (let i = 0; i < keys.length; i += 900)
    rows.push(...(await read(keys.slice(i, i + 900))));
  return rows;
}

export async function tree(
  db: DatabaseConnection,
): Promise<Map<string, DepartmentSummary>> {
  const rows = await db.query
    .selectFrom('departments')
    .select(['id', 'name', 'parentId'])
    .where('deletedAt', 'is', null)
    .orderBy('sort')
    .orderBy('id')
    .execute<DepartmentRow>();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const result = new Map<string, DepartmentSummary>();
  for (const { id, name, parentId } of rows) {
    const ancestorIds: string[] = [];
    let parent = parentId;
    const seen = new Set([id]);
    while (parent !== null) {
      const row = byId.get(parent);
      if (!row || seen.has(parent))
        throw new Error('Invalid department hierarchy.');
      seen.add(parent);
      ancestorIds.push(parent);
      parent = row.parentId;
    }
    result.set(id, { id, name, ancestorIds: ancestorIds.reverse() });
  }
  return result;
}

export function expand(
  nodes: Map<string, DepartmentSummary>,
  ids: readonly string[],
  below = false,
): string[] {
  const selected = new Set(ids);
  return [...nodes.values()]
    .filter(
      (row) =>
        selected.has(row.id) ||
        (below && row.ancestorIds.some((id) => selected.has(id))),
    )
    .map((row) => row.id);
}

interface Account {
  id: string;
  name: string;
  username: string;
  disabledAt: unknown;
}
function person({ id, name, username, disabledAt }: Account): DepartmentPerson {
  return { id, name, username: username ?? '', disabled: disabledAt != null };
}
export async function people(
  db: DatabaseConnection,
  ids: readonly string[],
): Promise<Map<string, DepartmentPerson>> {
  const rows = await batches(ids, (part) =>
    db.query
      .selectFrom('user')
      .select(['id', 'name', 'username', 'disabledAt'])
      .where('kind', '=', 'person')
      .where('deletedAt', 'is', null)
      .where('id', 'in', part)
      .execute<Account>(),
  );
  return new Map(rows.map((row) => [row.id, person(row)]));
}
function active(db: DatabaseConnection) {
  return db.query
    .selectFrom('departmentAssignments as a')
    .innerJoin('user as u', 'u.id', 'a.userId')
    .innerJoin('departments as d', 'd.id', 'a.departmentId')
    .where('a.endedAt', 'is', null)
    .where('d.deletedAt', 'is', null)
    .where('u.deletedAt', 'is', null)
    .where('u.kind', '=', 'person');
}
export async function members(
  db: DatabaseConnection,
  ids: readonly string[],
  leadersOnly: boolean,
): Promise<Record<string, DepartmentPerson[]>> {
  const rows = await batches(ids, (part) => {
    const query = active(db)
      .select([
        'a.departmentId',
        'u.id',
        'u.name',
        'u.username',
        'u.disabledAt',
      ])
      .where('a.departmentId', 'in', part)
      .orderBy('a.id');
    return (leadersOnly ? query.where('a.isLeader', '=', true) : query).execute<
      Account & { departmentId: string }
    >();
  });
  const result: Record<string, DepartmentPerson[]> = Object.fromEntries(
    ids.map((id) => [id, []]),
  );
  for (const row of rows) result[row.departmentId].push(person(row));
  return result;
}
interface Assignment {
  userId: string;
  assignmentId: string;
  departmentId: string;
  jobTitleId: string | null;
  jobTitleName: string | null;
  isPrimary: boolean | number;
  isLeader: boolean | number;
}
export async function assignments(
  db: DatabaseConnection,
  ids: readonly string[],
  nodes: Map<string, DepartmentSummary>,
): Promise<Record<string, UserDepartment[]>> {
  const rows = await batches(ids, (part) =>
    active(db)
      .leftJoin('departmentJobTitles as p', 'p.id', 'a.jobTitleId')
      .select([
        'a.id as assignmentId',
        'a.departmentId',
        'a.userId',
        'a.isPrimary',
        'a.isLeader',
        'a.jobTitleId',
        'p.name as jobTitleName',
      ])
      .where('a.userId', 'in', part)
      .orderBy('a.isPrimary', 'desc')
      .orderBy('a.id')
      .execute<Assignment>(),
  );
  const result: Record<string, UserDepartment[]> = Object.fromEntries(
    ids.map((id) => [id, []]),
  );
  for (const {
    userId,
    assignmentId,
    departmentId,
    jobTitleId,
    jobTitleName,
    isPrimary,
    isLeader,
  } of rows) {
    const node = nodes.get(departmentId);
    if (node)
      result[userId].push({
        ...node,
        assignmentId,
        departmentId,
        jobTitleId,
        jobTitle:
          jobTitleId && jobTitleName
            ? { id: jobTitleId, name: jobTitleName }
            : null,
        isLeader: Boolean(isLeader),
        isPrimary: Boolean(isPrimary),
      });
  }
  return result;
}
