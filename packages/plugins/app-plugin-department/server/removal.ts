import { fail, version, group } from './storage.js';
import type { Plan } from './directory.js';
import type { Input } from './routes/schemas.js';
export function remove(
  plan: Plan,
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
  const history = group(plan.rows);
  const removal = {
    records:
      records.mode === 'transfer'
        ? { mode: 'transfer' as const, departmentId: records.departmentId }
        : { mode: 'archive' as const },
    members: [] as {
      userId: string;
      assignmentId: string;
      to: string;
      wasPrimary: boolean;
    }[],
  };
  for (const r of rows) {
    const to = overrides.get(r.id) ?? members.default;
    if (!to)
      fail('MEMBER_DISPOSITION_REQUIRED', {
        count: rows.length - overrides.size,
      });
    removal.members.push({
      userId: r.userId,
      assignmentId: r.id,
      to: to === 'leave' ? 'leave' : to.departmentId,
      wasPrimary: r.isPrimary,
    });
    const rest = plan.assignments
      .get(r.userId)!
      .filter((a) => a.departmentId !== id);
    if (to === 'leave') {
      if (r.isPrimary && rest.length) {
        const oldest = history
          .get(r.userId)!
          .filter((a) => a.departmentId !== id)
          .sort(
            (a, b) =>
              +new Date(a.startedAt) - +new Date(b.startedAt) ||
              a.id.localeCompare(b.id),
          )[0];
        rest.find((a) => a.departmentId === oldest.departmentId)!.isPrimary =
          true;
      }
    } else {
      const existing = rest.find((a) => a.departmentId === to.departmentId);
      if (existing) {
        existing.isPrimary ||= r.isPrimary;
        existing.positionId ??= r.positionId;
      } else
        rest.push({
          departmentId: to.departmentId,
          positionId: r.positionId,
          isPrimary: r.isPrimary,
          isLeader: false,
        });
      plan.transferred.add(r.userId);
    }
    plan.assignments.set(r.userId, rest);
  }
  row.recordsDisposition = records.mode;
  row.recordsTransferredToId =
    records.mode === 'transfer' ? records.departmentId : null;
  plan.departments.delete(id);
  plan.removals.set(id, removal);
}
