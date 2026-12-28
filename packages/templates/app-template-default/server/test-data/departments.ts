import { dates, type Fixtures } from './fixtures.js';

export function department(data: Fixtures, n: number) {
  const id = String(700000 + n);
  data.add(
    'departments',
    { id, name: 'Department ' + n, sort: n, ...dates },
    { id },
  );
  // Each top-level department belongs to its own scope, with no ancestors.
  const scope = 'scope-' + id;
  data.add(
    'department_scope_entries',
    { id: scope, department_id: id, ancestor_id: id, mode: 'self' },
    { id: scope, departmentId: id, ancestorId: id, mode: 'self' },
  );
  return id;
}

export function jobTitle(data: Fixtures, n: number) {
  const id = String(710000 + n);
  data.add(
    'department_job_titles',
    { id, name: 'Job title ' + n, ...dates },
    { id },
  );
  if (n === 1) data.values.jobTitleId = id;
  return id;
}

export function assign(
  data: Fixtures,
  userId: string,
  departmentId: string,
  jobTitleId?: string,
) {
  const id = 'primary-' + userId;
  data.add(
    'department_assignments',
    {
      id,
      user_id: userId,
      department_id: departmentId,
      job_title_id: jobTitleId ?? null,
      is_primary: 1,
      started_at: dates.created_at,
      ...dates,
    },
    { id, userId, departmentId, jobTitleId: jobTitleId ?? null, isPrimary: 1 },
  );
}
