/** Departments chosen in the condition itself. */
export interface FixedDepartments {
  departmentIds: string[];
}
/**
 * The primary department of the person the condition is resolved for, or the department `up` levels above it. Levels
 * are counted in departments, whether or not those on the way have a leader.
 */
export interface SubjectDepartment {
  from: 'subject';
  up: number;
}
/** Whether a vacant department passes the request to the one above it, or names nobody. */
export type OnVacant = 'ascend' | 'stop';
export type FixedMembers = FixedDepartments & { includeDescendants?: boolean };
export type SubjectMembers = SubjectDepartment & {
  includeDescendants?: boolean;
};
export type Members = FixedMembers | SubjectMembers;
export type SubjectLeaders = SubjectDepartment & { onVacant: OnVacant };
export type Leaders = FixedDepartments | SubjectLeaders;
export interface Superiors {
  level: number;
  type: 'department' | 'direct';
}

/** The most levels above the subject's own department a condition may name. */
export const MAX_DEPARTMENT_LEVELS = 100;

export function fromSubject<T extends Members | Leaders>(
  params: T,
): params is Extract<T, SubjectDepartment> {
  return 'from' in params && params.from === 'subject';
}

export function peopleTitle(
  name:
    | 'members'
    | 'leaders'
    | 'fixedMembers'
    | 'fixedLeaders'
    | 'subjectLeaders'
    | 'subjectSuperiors',
): { key: string; title: string; titleI18nKey: string; titleI18nNs: string } {
  const titles = {
    members: 'Department members',
    leaders: 'Department leaders',
    fixedMembers: 'Members of specific departments',
    fixedLeaders: 'Leaders of specific departments',
    subjectLeaders: 'Leaders of the primary department',
    subjectSuperiors: 'Superiors',
  };
  return {
    key: 'department.' + name,
    title: titles[name],
    titleI18nKey: 'userScopes.' + name,
    titleI18nNs: '@nocobase/app-plugin-department',
  };
}
