import type { ReactElement, ReactNode } from 'react';

import { useRunText } from './run-text.js';

/** The heading over the departments or the users of a sync, with how many something happens to. */
export function ItemsHeading({
  title,
  count,
  description,
  children,
}: {
  readonly title: string;
  readonly count?: number;
  readonly description?: string;
  /** An action, at the end. */
  readonly children?: ReactNode;
}): ReactElement {
  const text = useRunText();
  return (
    <div className='flex flex-wrap items-end justify-between gap-2'>
      <div className='space-y-1'>
        <h3 className='flex items-baseline gap-1.5 text-sm font-medium'>
          {title}
          {count === undefined ? null : (
            <span className='font-normal text-muted-foreground tabular-nums'>
              {text.number(count)}
            </span>
          )}
        </h3>
        {description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  );
}
