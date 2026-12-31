import {
  actionAccess,
  pageAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

/** The authorization resource of departments, members and job titles (`department.read`, `department.manage`). */
export const DEPARTMENT_RESOURCE = 'department';

/** Page access of Departments & members and Job titles, in System settings and in the business menu alike. */
export const DEPARTMENT_PAGE: AccessCheck<'page'> = pageAccess(
  'settings.department',
);

/** What the management API checks, and what the pages check too: `read` shows the data, `manage` enables changes. */
export const DEPARTMENT_ACCESS: Readonly<
  Record<'read' | 'manage', AccessCheck<'resource'>>
> = Object.freeze({
  read: actionAccess(DEPARTMENT_RESOURCE, 'read'),
  manage: actionAccess(DEPARTMENT_RESOURCE, 'manage'),
});
