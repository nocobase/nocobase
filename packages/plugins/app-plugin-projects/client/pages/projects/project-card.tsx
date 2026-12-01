import { useTranslation } from '@nocobase/i18n/client';
import type { Row } from '@tanstack/react-table';
import { LockIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import type { ProjectListItem } from '../../../shared/projects.js';
import { PmPriorityLabel } from '../../components/pm-badges.js';
import { usePmFormatters } from '../../lib/format.js';
import { progressFromCounts } from './progress.js';
import { ProjectProgressBar, ProjectStatusBadge } from './project-badges.js';

/**
 * One project on a phone, in place of a table row that would scroll sideways: the whole card links to the project and
 * shows what the table's columns show, each value labelled because a card has no column headers.
 */
export function ProjectCard({
  row,
}: {
  readonly row: Row<ProjectListItem>;
}): ReactElement {
  const { t } = useTranslation();
  const format = usePmFormatters();
  const project = row.original;
  const progress = progressFromCounts(project.issueCounts);
  return (
    <Link
      to={encodeURIComponent(project.id)}
      className='flex flex-col gap-2 rounded-lg border bg-card p-3 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50'
    >
      <div className='flex min-w-0 items-start justify-between gap-2'>
        <span className='flex min-w-0 items-center gap-1.5 font-medium'>
          <span className='truncate'>{project.name}</span>
          {project.visibility === 'members' ? (
            <LockIcon
              className='size-3.5 shrink-0 text-muted-foreground'
              aria-label={t('projects.visibility.members')}
            />
          ) : null}
        </span>
        <ProjectStatusBadge status={project.status} />
      </div>
      <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
        <PmPriorityLabel priority={project.priority} />
        <ProjectProgressBar
          {...progress}
          label={t('projects.progressLabel', {
            done: progress.done,
            total: progress.total,
          })}
        />
      </div>
      <dl className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground'>
        <div className='flex min-w-0 gap-1'>
          <dt>{t('projects.columns.lead')}</dt>
          <dd className='truncate text-foreground'>
            {project.lead?.name ?? '—'}
          </dd>
        </div>
        <div className='flex gap-1'>
          <dt>{t('projects.columns.members')}</dt>
          <dd className='text-foreground tabular-nums'>
            {project.memberCount}
          </dd>
        </div>
        {project.dueDate ? (
          <div className='flex gap-1'>
            <dt>{t('dates.due')}</dt>
            <dd className='whitespace-nowrap text-foreground'>
              {format.date(project.dueDate)}
            </dd>
          </div>
        ) : null}
      </dl>
    </Link>
  );
}
