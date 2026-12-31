import { fail, version, group } from './storage.js';
import type { Directory } from './directory-operations/read.js';
import type {
  DirectoryDraft,
  DepartmentRemoval,
  RemovedDepartment,
} from './tokens.js';
import type { Input } from './routes/schemas.js';
export function remove(
  plan: Directory,
  id: string,
  { members, records }: Input<'RemoveDepartment'>,
): void {
  const row = plan.tree.get(id);
  if (!row || row.deletedAt) fail('NOT_FOUND');
  if ([...plan.tree.values()].some((r) => !r.deletedAt && r.parentId === id))
    fail('DEPARTMENT_HAS_CHILDREN');
  const rows = plan.rows.filter((r) => r.departmentId === id);
  if (
    rows.length !== members.expected.count ||
    version(rows) !== members.expected.version
  )
    fail('MEMBERS_CHANGED');
  const validate = (to: typeof members.default) => {
    if (
      to &&
      to !== 'leave' &&
      (to.departmentId === id || !plan.departments.has(to.departmentId))
    )
      fail('REFERENCED_RESOURCE_NOT_FOUND');
  };
  validate(members.default);
  if (records.mode === 'transfer') validate(records);
  const ids = new Set(rows.map((r) => r.id));
  const overrides = new Map<string, typeof members.default>();
  for (const { to, assignmentIds } of members.groups) {
    validate(to);
    for (const key of assignmentIds) {
      if (!ids.has(key)) fail('REFERENCED_RESOURCE_NOT_FOUND');
      if (overrides.has(key)) fail('INVALID_INPUT');
      overrides.set(key, to);
    }
  }

  const destinations = new Map<string, { departmentId: string } | 'leave'>();
  for (const row of rows) {
    const to = overrides.get(row.id) ?? members.default;
    if (to) destinations.set(row.userId, to);
  }
  applyRemoval(plan, id, { members: destinations, records });
}
export function applyRemoval(
  directory: DirectoryDraft,
  id: string,
  removal: DepartmentRemoval,
): void {
  applyRemovals(directory, new Map([[id, removal]]));
}

export function applyRemovals(
  directory: DirectoryDraft,
  removals: ReadonlyMap<string, DepartmentRemoval>,
  defaultDisposition?: 'leave',
): void {
  const children = new Map<string, number>();
  for (const d of directory.departments.values()) {
    const parent = d.ancestorIds.at(-1);
    if (parent !== undefined)
      children.set(parent, (children.get(parent) ?? 0) + 1);
  }
  const users = new Map<string, Set<string>>();
  for (const id of removals.keys()) users.set(id, new Set());
  const order = new Map<string, number>();
  for (const [userId, rows] of directory.assignments) {
    order.set(userId, order.size);
    for (const row of rows) users.get(row.departmentId)?.add(userId);
  }
  const history = group((directory as Partial<Directory>).rows ?? []);
  const removed = new Map(directory.removals);
  for (const [id, removal] of removals) applyRemoval(id, removal);

  function applyRemoval(id: string, { members, records }: DepartmentRemoval) {
    const department = directory.departments.get(id);
    if (!department) fail('NOT_FOUND');
    if (children.get(id)) fail('DEPARTMENT_HAS_CHILDREN');
    function validateTarget(target: string) {
      if (target === id || !directory.departments.has(target))
        fail('REFERENCED_RESOURCE_NOT_FOUND');
    }
    if (records.mode === 'transfer') validateTarget(records.departmentId);
    const affected = [];
    let missing = 0;
    // Transfers may append an earlier user to a later department.
    const ids = [...users.get(id)!].sort(
      (a, b) => order.get(a)! - order.get(b)!,
    );
    for (const userId of ids) {
      const rows = directory.assignments.get(userId)!;
      const assignment = rows.find((r) => r.departmentId === id);
      if (!assignment) continue;
      const to = members.get(userId) ?? defaultDisposition;
      if (!to) {
        missing++;
        continue;
      }
      if (to !== 'leave') validateTarget(to.departmentId);
      affected.push({ userId, rows, assignment, to });
    }
    if (missing) fail('MEMBER_DISPOSITION_REQUIRED', { count: missing });
    const changes: RemovedDepartment['members'][number][] = [];
    for (const { userId, rows, assignment, to } of affected) {
      const previous = history.get(userId) ?? [];
      const source = previous.find((r) => r.departmentId === id);
      // An assignment created and removed in this write has no stored row to close.
      if (source)
        changes.push({
          userId,
          assignmentId: source.id,
          to: to === 'leave' ? 'leave' : to.departmentId,
          wasPrimary: source.isPrimary,
        });
      const rest = rows.filter((r) => r.departmentId !== id);
      if (to === 'leave') {
        if (assignment.isPrimary && rest.length) {
          const remaining = new Map(rest.map((r) => [r.departmentId, r]));
          const oldest = previous
            .filter((r) => remaining.has(r.departmentId))
            .sort(
              (a, b) =>
                +new Date(a.startedAt) - +new Date(b.startedAt) ||
                a.id.localeCompare(b.id),
            )[0];
          const next = oldest ? remaining.get(oldest.departmentId)! : rest[0];
          next.isPrimary = true;
        }
      } else {
        const { departmentId } = to;
        users.get(departmentId)?.add(userId);
        const existing = rest.find((r) => r.departmentId === departmentId);
        const { jobTitleId, isPrimary } = assignment;
        if (jobTitleId && !existing?.jobTitleId) {
          (directory.carriedAssignments ??= []).push({
            userId,
            departmentId,
            jobTitleId,
          });
        }
        if (existing) {
          existing.isPrimary ||= isPrimary;
          existing.jobTitleId ??= jobTitleId;
        } else
          rest.push({ departmentId, jobTitleId, isPrimary, isLeader: false });
      }
      directory.assignments.set(userId, rest);
    }
    directory.departments.delete(id);
    const parent = department.ancestorIds.at(-1);
    if (parent !== undefined) children.set(parent, children.get(parent)! - 1);
    directory.removals = removed.set(id, {
      members: changes,
      records,
    });
  }
}
