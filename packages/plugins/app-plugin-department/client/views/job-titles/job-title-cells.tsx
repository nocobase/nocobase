import { useTranslation } from '@nocobase/i18n/client';
import type { ComponentProps, ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import { RecordLink } from '../../components/record-link.js';
import { StatusBadge } from '../../components/status-badge.js';
import type { JobTitle } from '../../lib/api.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/** The job title's dialog: its editor, or the same read-only for a viewer who may not manage. It keeps the list's query. */
function useJobTitlePath(jobTitle: JobTitle) {
  const { search } = useLocation();
  return { pathname: encodeURIComponent(jobTitle.id), search };
}

export function JobTitleLink({
  jobTitle,
  ...props
}: Omit<ComponentProps<typeof Link>, 'to'> & {
  readonly jobTitle: JobTitle;
}): ReactElement {
  return <Link {...props} to={useJobTitlePath(jobTitle)} />;
}

export function JobTitleName({
  jobTitle,
  className,
}: {
  readonly jobTitle: JobTitle;
  readonly className?: string;
}): ReactElement {
  return (
    <RecordLink to={useJobTitlePath(jobTitle)} className={className}>
      {jobTitle.name}
    </RecordLink>
  );
}

export function JobTitleStatus({
  jobTitle,
}: {
  readonly jobTitle: JobTitle;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <StatusBadge tone={jobTitle.enabled ? 'success' : 'neutral'}>
      {t(
        jobTitle.enabled
          ? 'jobTitle.status.enabled'
          : 'jobTitle.status.disabled',
      )}
    </StatusBadge>
  );
}
