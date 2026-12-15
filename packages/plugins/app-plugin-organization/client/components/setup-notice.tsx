/**
 * The note pages show while the organization has no department, above what they can still show, such as the
 * Members page's "All people". "Go to organization management" opens this application's Departments page, which every
 * reader of the organization may open; the page decides there what the viewer may create.
 */
import { Building2Icon, ChevronRightIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { buttonVariants } from './ui/button.js';
import { useOrganizationTranslation } from '../lib/i18n.js';

/** The Departments page's absolute path, where the organization is built. */
export const ORGANIZATION_MANAGEMENT_PATH =
  '/settings/organization/departments';

export function OrganizationSetupNotice({
  message,
}: {
  /** The note's text; "The organization is not set up yet. Create departments to arrange members." by default. */
  readonly message?: string;
}): ReactElement {
  const { t } = useOrganizationTranslation();
  return (
    <section
      aria-label={t('setup.label')}
      className='flex flex-wrap items-center gap-3 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-sm'
    >
      <Building2Icon
        aria-hidden='true'
        className='size-4 shrink-0 text-muted-foreground'
      />
      <p className='min-w-0 flex-1 basis-56'>{message ?? t('setup.members')}</p>
      <Link
        to={ORGANIZATION_MANAGEMENT_PATH}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        {t('setup.action')}
        <ChevronRightIcon />
      </Link>
    </section>
  );
}
