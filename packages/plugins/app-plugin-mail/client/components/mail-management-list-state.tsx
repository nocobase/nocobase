import type { ReactElement, ReactNode } from 'react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty.js';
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

/** A signature, template or label list with nothing in it yet. */
export function MailManagementListEmpty({
  icon,
  title,
  description,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description?: string;
}): ReactElement {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant='icon'>{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description ? (
          <EmptyDescription>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
    </Empty>
  );
}

/** A search that matches nothing in the list. */
export function MailManagementListNoMatches({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <p className='px-4 py-6 text-center text-sm text-muted-foreground'>
      {children}
    </p>
  );
}
