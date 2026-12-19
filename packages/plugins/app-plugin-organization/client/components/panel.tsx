import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

/** A bordered section of a page with a title row; the two pages place a tree panel beside a detail panel. */
export function Panel({
  title,
  actions,
  children,
  className,
  labelledBy,
}: {
  readonly title: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
  readonly labelledBy: string;
}): ReactElement {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        'min-w-0 rounded-xl border bg-card text-card-foreground',
        className,
      )}
    >
      <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
        <h2
          id={labelledBy}
          className='min-w-0 truncate text-base font-semibold'
        >
          {title}
        </h2>
        {actions ? (
          <div className='flex flex-wrap items-center gap-2'>{actions}</div>
        ) : null}
      </div>
      <div className='p-4'>{children}</div>
    </section>
  );
}

/** The two-column frame: the tree on the left, the details on the right; stacked below 1024px. */
export function TwoPanes({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid items-start gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]'>
      {children}
    </div>
  );
}
