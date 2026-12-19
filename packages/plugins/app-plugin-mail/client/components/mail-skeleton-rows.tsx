import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Skeleton } from './ui/skeleton.js';

/** Placeholder rows while a tab's first request loads. */
export function SkeletonRows({
  rows = 3,
  className,
}: {
  readonly rows?: number;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div
      aria-busy='true'
      aria-label={t('pages.loading', { defaultValue: 'Loading…' })}
      className={cn('divide-y rounded-lg border', className)}
      role='status'
    >
      {Array.from({ length: rows }, (_, index) => (
        <div className='flex items-center gap-4 p-4' key={index}>
          <Skeleton className='size-9 shrink-0 rounded-lg' />
          <div className='grid flex-1 gap-2'>
            <Skeleton className='h-3.5 w-1/3' />
            <Skeleton className='h-3 w-1/2' />
          </div>
        </div>
      ))}
    </div>
  );
}
