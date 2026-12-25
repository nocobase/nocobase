import type { ReactElement } from 'react';

import { Skeleton } from './ui/skeleton.js';

/** The shape of a signature, template or label list while it loads. */
export function MailManagementListLoading({
  label,
}: {
  readonly label: string;
}): ReactElement {
  return (
    <div
      aria-busy='true'
      aria-label={label}
      className='flex flex-col gap-2 px-3 pb-3'
      role='status'
    >
      <Skeleton className='h-9 w-full' />
      <Skeleton className='h-9 w-full' />
      <Skeleton className='h-9 w-full' />
    </div>
  );
}
