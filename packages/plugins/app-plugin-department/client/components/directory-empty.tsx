import type { ReactElement, ReactNode } from 'react';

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
 * no department at all: a centered box under the page's header and tabs with a title, one sentence and the page's main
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
      className='min-h-80 border bg-card px-4 py-10 md:min-h-[26rem]'
    >
      <EmptyHeader>
        <EmptyMedia variant='icon' className='size-10'>
          {icon}
        </EmptyMedia>
        <EmptyTitle role='heading' aria-level={2} className='text-base'>
          {title}
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}
