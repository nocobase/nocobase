import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: ReactNode;
  /** Badges beside the title, such as a task's type and state. */
  readonly badges?: ReactNode;
  readonly description?: ReactNode;
  /** Page-level actions, aligned to the right of the title from the `sm` breakpoint up. */
  readonly actions?: ReactNode;
  /** `h1` for the page, `h2` for a view inside it such as a task's detail. */
  readonly level?: 1 | 2;
}

/** The heading of a page or of a view inside it: the title with its badges, a description and the actions. */
export function PageHeader({
  actions,
  badges,
  description,
  title,
  level = 1,
}: PageHeaderProps): ReactElement {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <header className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <Heading
            className={
              level === 1
                ? 'font-heading text-2xl font-semibold tracking-tight'
                : 'font-heading text-xl font-semibold tracking-tight'
            }
          >
            {title}
          </Heading>
          {badges}
        </div>
        {description ? (
          <p className='mt-1.5 max-w-3xl text-sm text-muted-foreground'>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className='flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end'>
          {actions}
        </div>
      ) : null}
    </header>
  );
}
