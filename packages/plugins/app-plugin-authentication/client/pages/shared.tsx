import { cn } from 'cn';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { useAuthenticationTranslation } from './i18n.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Spinner } from '../components/ui/spinner.js';
import type { ConfigOrigin } from '../settings/data.js';

/**
 * The frame of a settings page and its heading, `PageContainer` with a `PageHeader`. The plugin's own pages use those
 * two directly; this stays for pages that were ejected while they used it.
 */
export function SettingsPage({
  title,
  description,
  eyebrow,
  actions,
  children,
}: {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly eyebrow?: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <PageContainer>
      <PageHeader
        title={title}
        description={description}
        eyebrow={eyebrow}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}

/** A bordered block with an optional title row. */
export function Panel({
  title,
  meta,
  actions,
  children,
  className,
}: {
  readonly title?: ReactNode;
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
  readonly children?: ReactNode;
  readonly className?: string;
}): ReactElement {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-card text-card-foreground',
        className,
      )}
    >
      {title || actions ? (
        <div className='flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3'>
          <h2 className='text-sm font-semibold'>{title}</h2>
          {meta ? (
            <span className='text-xs text-muted-foreground'>{meta}</span>
          ) : null}
          {actions ? (
            <div className='ml-auto flex flex-wrap items-center gap-2'>
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

const SOURCE_STYLES: Record<ConfigOrigin['source'], string> = {
  env: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  store: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  file: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  code: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  default: 'border-border text-muted-foreground',
};

/** Where a value comes from: an environment variable (named), `config.yml`, code or a default. */
export function SourceBadge({
  origin,
}: {
  readonly origin: Pick<ConfigOrigin, 'source' | 'env'>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <span className='inline-flex flex-wrap items-center gap-1'>
      <Badge
        variant='outline'
        className={cn('border-transparent', SOURCE_STYLES[origin.source])}
      >
        {t(`settings.source.${origin.source}`)}
      </Badge>
      {origin.env ? (
        <code className='text-xs text-muted-foreground'>{origin.env}</code>
      ) : null}
    </span>
  );
}

/** A green "on" or a muted "not configured" status. */
export function StatusBadge({
  on,
  children,
  tone = 'muted',
}: {
  readonly on: boolean;
  readonly children: ReactNode;
  readonly tone?: 'muted' | 'warning';
}): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        on
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : tone === 'warning'
            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
            : 'bg-muted text-muted-foreground',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 rounded-full',
          on
            ? 'bg-emerald-600'
            : tone === 'warning'
              ? 'bg-amber-600'
              : 'border border-current',
        )}
      />
      {children}
    </span>
  );
}

/** A step of a guide: its label beside its content, stacked on narrow screens. */
export function GuideStep({
  label,
  children,
}: {
  readonly label: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4'>
      <div className='pt-1.5 text-sm font-semibold'>{label}</div>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

/** The warning a guide shows while `app.publicOrigin` is not set. */
export function PublicOriginWarning({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <p className='mt-2 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200'>
      <TriangleAlertIcon className='mt-0.5 size-3.5 shrink-0' aria-hidden />
      {children}
    </p>
  );
}

/**
 * The settings could not be read: say so and offer a retry. A page that builds something from the settings shows this
 * instead, so nothing is built from guesses such as the address being browsed.
 */
export function SettingsLoadError({
  onRetry,
  retrying = false,
  message,
}: {
  readonly onRetry: () => void;
  /** A retry is running: the button waits with a spinner. */
  readonly retrying?: boolean;
  /** What could not be loaded; defaults to the settings. */
  readonly message?: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <div
      role='alert'
      className='flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm'
    >
      {message ?? t('settings.loadFailed')}
      <RetryButton onRetry={onRetry} retrying={retrying} />
    </div>
  );
}

/** Retry for a failed read: disabled with a spinner while the retry runs. */
export function RetryButton({
  onRetry,
  retrying,
}: {
  readonly onRetry: () => void;
  readonly retrying: boolean;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <Button
      size='sm'
      variant='outline'
      disabled={retrying}
      aria-busy={retrying}
      onClick={onRetry}
    >
      {retrying ? <Spinner /> : null}
      {t('settings.retry')}
    </Button>
  );
}
