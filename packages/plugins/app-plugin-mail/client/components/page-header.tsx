import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  /** Leave it empty when the page that embeds this one already shows its own heading: the actions keep their place. */
  readonly title: ReactNode;
  /**
   * A short line about the page. On a phone it shows at most two lines, so the first screen reaches the page's content
   * (mobile.md M1.1); wider screens show all of it. Keep what the user must read elsewhere, such as an `Alert`.
   */
  readonly description?: ReactNode;
  /** A small label above the title, such as the workspace or section. Shown from 640px up; phones leave it out. */
  readonly eyebrow?: ReactNode;
  /**
   * Page-level actions, beside the title so a phone does not spend a row on them. On a phone the title keeps at least
   * 12rem: one primary action fits beside it, while several actions wrap together onto one row under the title instead
   * of squeezing it. Keep one primary action and put the rest in a menu.
   */
  readonly actions?: ReactNode;
}

/** The heading of a page: its only `h1`, an optional description, and the actions that apply to the whole page. */
export function PageHeader({
  actions,
  description,
  eyebrow,
  title,
}: PageHeaderProps): ReactElement {
  return (
    <header className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 sm:gap-x-4 sm:gap-y-2'>
      {title || eyebrow ? (
        <div className='min-w-0'>
          {eyebrow ? (
            <div className='mb-1 hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:flex'>
              {eyebrow}
            </div>
          ) : null}
          {title ? (
            <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em] break-words'>
              {title}
            </h1>
          ) : null}
        </div>
      ) : (
        <span aria-hidden='true' />
      )}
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
