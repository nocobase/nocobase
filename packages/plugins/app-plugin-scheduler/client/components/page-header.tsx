import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: ReactNode;
  /** Badges beside the title, such as a task's type and state. */
  readonly badges?: ReactNode;
  readonly description?: ReactNode;
  /**
   * Page-level actions, kept at the right of the title on every viewport so a phone does not wrap them under the
   * description.
   */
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
    <header className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 sm:gap-x-4 sm:gap-y-2'>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <Heading
            className={
              level === 1
                ? 'font-heading text-2xl font-semibold tracking-[-0.035em] break-words'
                : 'font-heading text-xl font-semibold tracking-tight break-words'
            }
          >
            {title}
          </Heading>
          {badges}
        </div>
      </div>
      {description ? (
        <p className='col-span-2 row-start-2 line-clamp-2 min-w-0 max-w-2xl text-sm leading-6 text-muted-foreground sm:col-span-1 sm:line-clamp-none'>
          {description}
        </p>
      ) : null}
      {actions ? (
        <div
          className={`col-start-2 row-start-1 flex max-w-full flex-wrap items-center justify-end gap-2 sm:shrink-0 sm:flex-nowrap${
            description ? ' sm:row-span-2 sm:self-end' : ''
          }`}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}
