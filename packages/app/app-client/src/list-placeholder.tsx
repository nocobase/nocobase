import { useTranslation } from '@nocobase/i18n/client';
import { CircleAlert, Inbox, SearchX } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { APP_CLIENT_NAMESPACE } from './namespace.js';
import { usePendingFeedback } from './pending-feedback.js';

/**
 * How much room the placeholder takes. `page` stands in for a page's main list on the bare page canvas; `inline` sits
 * inside a card, drawer or panel that already has its own frame. Neither draws a card or a border.
 */
export type ListPlaceholderDensity = 'page' | 'inline';

/** What a page may say in its own words; each part left out keeps the translated default. */
export interface ListPlaceholderContent {
  /** A line icon such as `<MonitorIcon />`; `null` leaves the icon tile out. */
  readonly icon?: ReactNode;
  readonly title?: ReactNode;
  /** One sentence. */
  readonly description?: ReactNode;
}

export interface ListEmptyProps extends ListPlaceholderContent {
  readonly density?: ListPlaceholderDensity;
  /**
   * Only for a page without a create button in its header. The standard create action stays in the page header and is
   * not repeated here.
   */
  readonly action?: ReactNode;
}

export interface ListNoResultsProps extends ListPlaceholderContent {
  readonly density?: ListPlaceholderDensity;
  /** Resets every applied search and filter; shows "Clear filters". Leave it out when there is nothing to clear. */
  readonly onClear?: () => void;
}

export interface ListErrorProps extends ListPlaceholderContent {
  readonly density?: ListPlaceholderDensity;
  /** Reads the same query again; shows "Retry". Leave it out when retrying cannot help, such as for a 403. */
  readonly onRetry?: () => void;
  /** The retry is in flight: the button is disabled at once and names the wait after the shared display delay. */
  readonly retrying?: boolean;
}

/** The per-state wording and the density a table or list hands to the placeholder it renders. */
export interface ListPlaceholderOptions {
  readonly density?: ListPlaceholderDensity;
  readonly empty?: ListPlaceholderContent;
  readonly noResults?: ListPlaceholderContent;
  readonly error?: ListPlaceholderContent;
}

const DENSITY = {
  // Half the viewport under a page header puts the content slightly above the middle of the main area.
  page: 'min-h-[max(340px,50svh)] py-12',
  inline: 'min-h-[140px] py-8',
} as const;

// The outline button of the application's own `Button`, which this package cannot import.
const BUTTON =
  'mt-4 inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-background bg-clip-padding px-2.5 text-sm font-medium whitespace-nowrap text-foreground transition-all outline-none select-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none dark:border-input dark:bg-input/30 dark:hover:bg-input/50';

function Placeholder({
  state,
  density = 'page',
  icon,
  title,
  description,
  children,
}: ListPlaceholderContent & {
  readonly state: 'empty' | 'no-results' | 'error';
  readonly density?: ListPlaceholderDensity;
  readonly children?: ReactNode;
}): ReactElement {
  const tone =
    state === 'error'
      ? 'border-destructive/20 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20'
      : 'border-border bg-card/90 text-muted-foreground';
  return (
    <div
      data-slot='list-placeholder'
      data-state={state}
      data-density={density}
      className={`flex w-full min-w-0 flex-col items-center justify-center px-4 text-center ${DENSITY[density]}`}
    >
      {/* The live region holds the message alone, so the button is not read out with it. */}
      <div
        role={state === 'error' ? 'alert' : 'status'}
        className='flex max-w-md min-w-0 flex-col items-center'
      >
        {icon === null ? null : (
          <div
            aria-hidden='true'
            data-slot='list-placeholder-icon'
            className={`mb-4 flex size-[40px] shrink-0 items-center justify-center rounded-lg border shadow-2xs [&_svg]:size-[20px] ${tone}`}
          >
            {icon}
          </div>
        )}
        <p className='text-sm font-medium wrap-anywhere text-foreground'>
          {title}
        </p>
        {description === undefined || description === null ? null : (
          <div className='mt-2 text-sm text-pretty wrap-anywhere text-muted-foreground'>
            {description}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * The collection has no records at all: the read succeeded, the total is zero and no search, filter, status or time
 * range is applied. Never use it for a query that matched nothing; that is {@link ListNoResults}.
 */
export function ListEmpty({
  icon = <Inbox />,
  title,
  description,
  density,
  action,
}: ListEmptyProps): ReactElement {
  const { t } = useTranslation(APP_CLIENT_NAMESPACE);
  return (
    <Placeholder
      state='empty'
      density={density}
      icon={icon}
      title={title ?? t('list.empty.title', { defaultValue: 'No data yet' })}
      description={description}
    >
      {action ? <div className='mt-4'>{action}</div> : null}
    </Placeholder>
  );
}

/**
 * The query matched nothing. Keep the search box and filters visible above it. A list with a default time range or
 * status uses it too, with its own `title` saying what the current condition covers.
 */
export function ListNoResults({
  icon = <SearchX />,
  title,
  description,
  density,
  onClear,
}: ListNoResultsProps): ReactElement {
  const { t } = useTranslation(APP_CLIENT_NAMESPACE);
  return (
    <Placeholder
      state='no-results'
      density={density}
      icon={icon}
      title={
        title ??
        t('list.noResults.title', { defaultValue: 'No matching results' })
      }
      description={
        description ??
        t('list.noResults.description', {
          defaultValue: 'Adjust the search or filters and try again.',
        })
      }
    >
      {onClear ? (
        <button type='button' className={BUTTON} onClick={onClear}>
          {t('list.clearFilters', { defaultValue: 'Clear filters' })}
        </button>
      ) : null}
    </Placeholder>
  );
}

/**
 * The first read failed, so nothing is known about the records: show no count, empty text or create action with it. A
 * failed refresh keeps its rows instead.
 */
export function ListError({
  icon = <CircleAlert />,
  title,
  description,
  density,
  onRetry,
  retrying = false,
}: ListErrorProps): ReactElement {
  const { t } = useTranslation(APP_CLIENT_NAMESPACE);
  const pending = usePendingFeedback(retrying);
  return (
    <Placeholder
      state='error'
      density={density}
      icon={icon}
      title={
        title ?? t('list.error.title', { defaultValue: 'Unable to load data' })
      }
      description={
        description ??
        t('list.error.description', {
          defaultValue: 'Check your network connection and try again.',
        })
      }
    >
      {onRetry ? (
        <button
          type='button'
          className={BUTTON}
          disabled={retrying}
          aria-busy={retrying}
          onClick={onRetry}
        >
          {pending.visible
            ? t('list.retrying', { defaultValue: 'Retrying…' })
            : t('list.retry', { defaultValue: 'Retry' })}
        </button>
      ) : null}
    </Placeholder>
  );
}
