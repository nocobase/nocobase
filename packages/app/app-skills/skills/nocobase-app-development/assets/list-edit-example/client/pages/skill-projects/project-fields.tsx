import { useLocale, useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';
import { LongText } from '#components/long-text';
import { formatDueDate } from './fields.js';
import type { SkillProject } from './index.js';
import { ProjectStatusBadge } from './status-badge.js';

/**
 * A record's particulars as label–value pairs, two columns from `sm` up and one on a phone, an empty value as a muted
 * "—". The detail page and the quick-view drawer show the same fields this one way.
 */
export function ProjectFields({
  project,
}: {
  readonly project: SkillProject;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  return (
    <dl className='grid gap-x-6 gap-y-4 sm:grid-cols-2'>
      <Field label={t('skillProjects.name')}>
        <span className='break-words'>{project.name}</span>
      </Field>
      <Field label={t('skillProjects.status')}>
        <ProjectStatusBadge status={project.status} />
      </Field>
      <Field label={t('skillProjects.dueDate')}>
        {project.dueDate ? (
          <span className='tabular-nums'>
            {formatDueDate(project.dueDate, locale)}
          </span>
        ) : null}
      </Field>
      <Field label={t('skillProjects.descriptionField')} wide>
        {/* A long text where there is room: a few lines, then it unfolds in place on a click. */}
        {project.description ? (
          <LongText lines={4}>{project.description}</LongText>
        ) : null}
      </Field>
    </dl>
  );
}

function Field({
  label,
  wide = false,
  children,
}: {
  readonly label: string;
  /** A long value, such as a description, takes the whole row. */
  readonly wide?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      className={
        wide
          ? 'flex min-w-0 flex-col items-start gap-1 sm:col-span-2'
          : 'flex min-w-0 flex-col items-start gap-1'
      }
    >
      <dt className='text-sm text-muted-foreground'>{label}</dt>
      <dd className='w-full min-w-0'>
        {children ?? <span className='text-muted-foreground'>—</span>}
      </dd>
    </div>
  );
}
