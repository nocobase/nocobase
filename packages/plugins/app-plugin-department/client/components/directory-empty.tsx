import type { ReactElement, ReactNode } from 'react';

import { LoadingRows } from './department-frame.js';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty.js';

/**
 * What a page shows in place of its content while the organization has none of the records the page is about, such as
 * no department at all: centered on the page's own ground under its header and tabs, with a title, one sentence and the page's main
 * action, when the viewer may take it.
 */
export function DirectoryEmpty({
  icon,
  title,
  description,
  action,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <Empty
      data-directory-empty=''
      className='min-h-80 px-4 py-10 md:min-h-[26rem]'
    >
      <EmptyHeader>
        <EmptyMedia
          variant='icon'
          className='size-10 border bg-card/90 text-muted-foreground shadow-xs'
        >
          {icon}
        </EmptyMedia>
        <EmptyTitle
          role='heading'
          aria-level={2}
          className='text-sm font-medium'
        >
          {title}
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}

/**
 * What a page shows before it knows whether the organization has any of its records: a neutral placeholder as
 * high as the empty state, so neither the list's toolbar and actions nor the empty box appear only to be replaced a moment later.
 */
export function DirectoryLoading({
  label,
}: {
  readonly label: string;
}): ReactElement {
  return (
    <div
      role='status'
      aria-busy
      aria-label={label}
      data-directory-loading=''
      className='min-h-80 md:min-h-[26rem]'
    >
      <LoadingRows rows={8} />
    </div>
  );
}
