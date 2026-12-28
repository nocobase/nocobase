import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: ReactNode;
  /**
   * A short line about the page. On a phone it shows at most two lines, so the first screen reaches the page's content
   * (ui-rules.md M1.1); wider screens show all of it. Keep what the user must read elsewhere, such as an `Alert`.
   */
  readonly description?: ReactNode;
  /** A small label above the title, such as the workspace or section. Shown from 640px up; phones leave it out. */
  readonly eyebrow?: ReactNode;
  /**
   * Page-level actions, kept at the right of the title on every viewport when compact so a phone does not wrap them
   * under the description; wide multi-button actions wrap cleanly below the title rather than crushing it.
   */
  readonly actions?: ReactNode;
  /** A line under the description that every width shows in full, such as a related link. */
  readonly note?: ReactNode;
}

/** The heading of a page: its only `h1`, an optional description, and the actions that apply to the whole page. */
export function PageHeader({
  actions,
  description,
  eyebrow,
  note,
  title,
}: PageHeaderProps): ReactElement {
  const below = description || note;
  return (
    // On a phone the title shares row 1 with compact actions (wrapping wide actions below the title so `h1` is never
    // crushed) and the description takes the full width below; wider screens use a two-column grid with actions at the
    // bottom right of the header.
    <header className='flex flex-col gap-1 sm:grid sm:grid-cols-[minmax(min(100%,14rem),1fr)_minmax(0,auto)] sm:items-start sm:gap-x-4 sm:gap-y-2'>
      <div className='flex flex-wrap items-start justify-between gap-x-3 gap-y-2 sm:contents'>
        <div className='min-w-[min(100%,9rem)] flex-1 sm:min-w-0'>
          {eyebrow ? (
            <div className='mb-1 hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:flex'>
              {eyebrow}
            </div>
          ) : null}
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em] break-words max-md:py-0.5 max-md:text-xl'>
            {title}
          </h1>
        </div>
        {actions ? (
          <div
            className={`ms-auto flex max-w-full flex-wrap items-center justify-end gap-2 sm:col-start-2 sm:row-start-1 sm:ms-0 sm:self-end${
              below ? ' sm:row-span-2' : ''
            }`}
          >
            {actions}
          </div>
        ) : null}
      </div>
      {below ? (
        <div className='min-w-0 sm:col-start-1 sm:row-start-2'>
          {description ? (
            <p className='line-clamp-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:line-clamp-none'>
              {description}
            </p>
          ) : null}
          {note ? (
            <div
              className={
                description
                  ? 'mt-1 text-sm leading-6'
                  : 'max-w-2xl text-sm leading-6 text-muted-foreground'
              }
            >
              {note}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
