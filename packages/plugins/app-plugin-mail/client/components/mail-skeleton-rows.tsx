import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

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
      className={cn('divide-y rounded-xl border', className)}
      role='status'
    >
      {Array.from({ length: rows }, (_, index) => (
        <div className='flex items-center gap-4 p-4' key={index}>
          <span className='size-9 shrink-0 animate-pulse rounded-lg bg-muted' />
          <span className='grid flex-1 gap-2'>
            <span className='h-3.5 w-1/3 animate-pulse rounded bg-muted' />
            <span className='h-3 w-1/2 animate-pulse rounded bg-muted' />
          </span>
        </div>
      ))}
    </div>
  );
}
