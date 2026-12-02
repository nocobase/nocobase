import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  /** The `h1`'s id, for a region labelled by it. */
  readonly id?: string;
  readonly title: ReactNode;
  /**
   * A short line about the page. On a phone it shows at most two lines, so the first screen reaches the page's content;
   * wider screens show all of it.
   */
  readonly description?: ReactNode;
  /**
   * Page-level actions, beside the title so a phone does not spend a row on them. On a phone the title keeps at least
   * 12rem: one primary action fits beside it, while several actions wrap together onto one row under the title instead
   * of squeezing it. Keep one primary action and put the rest in a menu.
   */
  readonly actions?: ReactNode;
}

/**
 * The heading of a page: its only `h1`, an optional description, and the actions that apply to the whole page.
 * This plugin sizes it for a work tool: a 2xl title, a one-line description, the
 * actions vertically centred on the right with the one primary action last.
 */
export function PageHeader({
  actions,
  description,
  id,
  title,
}: PageHeaderProps): ReactElement {
  return (
    <header className='flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:items-center'>
      <div className='min-w-48 flex-1 sm:min-w-0'>
        <h1
          id={id}
          className='font-heading text-2xl font-semibold tracking-tight break-words'
        >
          {title}
        </h1>
        {description ? (
          <p className='mt-1.5 line-clamp-2 max-w-3xl text-sm text-muted-foreground sm:line-clamp-none'>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className='flex max-w-full flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap'>
          {actions}
        </div>
      ) : null}
    </header>
  );
}
