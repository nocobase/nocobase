import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import type { ComponentProps, ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import { DepartmentPath } from '../../components/department-path.js';
import { RecordLink } from '../../components/record-link.js';
import { StatusBadge } from '../../components/status-badge.js';
import type { Assignment, MemberRow } from '../../lib/api.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/**
 * The person's drawer: the member editor, or the same read-only for a viewer who may not manage. It keeps the list's
 * query, so closing it returns to the same list.
 */
function useMemberPath(row: MemberRow) {
  const { search } = useLocation();
  return { pathname: `users/${encodeURIComponent(row.user.id)}`, search };
}

export function MemberLink({
  row,
  ...props
}: Omit<ComponentProps<typeof Link>, 'to'> & {
  readonly row: MemberRow;
}): ReactElement {
  return <Link {...props} to={useMemberPath(row)} />;
}

/** A person's name opening their drawer, with their badges; the leader's shows in the department the list is about. */
export function MemberName({
  row,
  departmentId,
}: {
  readonly row: MemberRow;
  readonly departmentId: string | null;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const path = useMemberPath(row);
  const leaderHere =
    departmentId !== null &&
    row.assignments.some(
      (item) => item.departmentId === departmentId && item.isLeader,
    );
  return (
    <>
      <RecordLink to={path}>{row.user.name}</RecordLink>
      {leaderHere ? (
        <StatusBadge tone='info'>{t('members.leaderTag')}</StatusBadge>
      ) : null}
      {row.user.disabled ? (
        <StatusBadge>{t('members.disabledTag')}</StatusBadge>
      ) : null}
    </>
  );
}

/** A job title, saying in brackets when it was disabled; a disabled account has a badge beside the person's name. */
export function JobTitleName({
  name,
  enabled,
}: {
  readonly name: string;
  readonly enabled: boolean | null;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <>
      {name}
      {enabled ? null : (
        <span className='ms-1 text-xs text-muted-foreground'>
          ({t('jobTitle.disabledSuffix')})
        </span>
      )}
    </>
  );
}

/** Marks a department the person works in besides their primary one. */
export function ConcurrentBadge(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return <StatusBadge>{t('members.concurrentTag')}</StatusBadge>;
}

/**
 * Department and job title share one column, so its header and every line of its cells lay both out on this grid. Its
 * least width leaves the row's menu in sight beside the department tree in a 1280px window, whatever badges a name has.
 */
const ASSIGNMENT_GRID =
  'grid min-w-40 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-x-3';

/**
 * A person's assignments, one line each with its department and its job title, so the two stay side by side however far
 * a long department path wraps. Table columns size their cells apart from each other and could not keep them level.
 */
export function AssignmentLines({
  assignments,
}: {
  readonly assignments: readonly Assignment[];
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  if (assignments.length === 0)
    return (
      <div
        className={cn(
          ASSIGNMENT_GRID,
          'whitespace-normal text-muted-foreground',
        )}
      >
        <span>{t('people.noDepartment')}</span>
        <span>—</span>
      </div>
    );
  return (
    <ul className='space-y-1 whitespace-normal'>
      {assignments.map((item, position) => (
        // ui-component-exception: a person's own assignments inside one DataTable cell, not a record list; DataTable cannot keep the lines of two columns level
        <li
          key={item.id}
          className={cn(
            ASSIGNMENT_GRID,
            position > 0 && 'text-muted-foreground',
          )}
        >
          <span>
            <DepartmentPath path={item.departmentPath} />
            {item.isPrimary ? null : (
              <>
                {' '}
                <ConcurrentBadge />
              </>
            )}
          </span>
          <span
            className={cn(
              'wrap-anywhere',
              !item.jobTitleName && 'text-muted-foreground',
            )}
          >
            {item.jobTitleName ? (
              <JobTitleName
                name={item.jobTitleName}
                enabled={item.jobTitleEnabled}
              />
            ) : (
              '—'
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The header of the column `AssignmentLines` fills. */
export function AssignmentHeader(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <div className={ASSIGNMENT_GRID}>
      <span>{t('members.columns.department')}</span>
      <span>{t('members.columns.jobTitle')}</span>
    </div>
  );
}
