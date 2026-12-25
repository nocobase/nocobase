import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: ReactNode;
  /** Badges beside the title, such as a task's type and state. */
  readonly badges?: ReactNode;
  readonly description?: ReactNode;
  /**
   * Page-level actions, kept at the right of the title on every viewport when compact so a phone does not wrap them
   * under the description; wide multi-button actions wrap cleanly below the title rather than crushing it.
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
    <header className='flex flex-col gap-1 sm:grid sm:grid-cols-[minmax(min(100%,14rem),1fr)_minmax(0,auto)] sm:items-start sm:gap-x-4 sm:gap-y-2'>
      <div className='flex flex-wrap items-start justify-between gap-x-3 gap-y-2 sm:contents'>
        <div className='min-w-[min(100%,9rem)] flex-1 sm:min-w-0'>
          <div className='flex flex-wrap items-center gap-2'>
            <Heading
              className={
                level === 1
                  ? 'font-heading text-2xl font-semibold tracking-[-0.035em] break-words max-md:py-0.5 max-md:text-xl'
                  : 'font-heading text-xl font-semibold tracking-tight break-words'
              }
            >
              {title}
            </Heading>
            {badges}
          </div>
        </div>
        {actions ? (
          <div
            className={`ms-auto flex max-w-full flex-wrap items-center justify-end gap-2 sm:col-start-2 sm:row-start-1 sm:ms-0 sm:self-end${
              description ? ' sm:row-span-2' : ''
            }`}
          >
            {actions}
          </div>
        ) : null}
      </div>
      {description ? (
        <p className='line-clamp-2 min-w-0 max-w-2xl text-sm leading-6 text-muted-foreground sm:col-start-1 sm:row-start-2 sm:line-clamp-none'>
          {description}
        </p>
      ) : null}
    </header>
  );
}
