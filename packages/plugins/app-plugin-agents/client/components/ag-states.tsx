import {
  ApiClientError,
  ListError,
  type ListPlaceholderDensity,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { AlertCircleIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { cn } from 'cn';
import type { FirstLoadFailure } from '../hooks/use-first-load-failure.js';
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from './ui/alert.js';
import { Button } from './ui/button.js';
import { Skeleton } from './ui/skeleton.js';

/** Rows shaped like a table while it loads. */
export function AgListSkeleton({
  rows = 4,
  className,
}: {
  readonly rows?: number;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <div
      role='status'
      aria-label={t('common.loading')}
      className={cn('space-y-2 rounded-lg border bg-card p-3', className)}
    >
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className='h-7 w-full' />
      ))}
    </div>
  );
}

/** What a failed read says, by its HTTP status. */
function failureTextKey(status: number | undefined): string {
  return status === 403
    ? 'common.forbidden'
    : status === 404
      ? 'common.notFound'
      : 'common.requestFailed';
}

/** A failed load inside a panel or beside kept data, with a retry button (none for 403, which retrying cannot fix). */
export function AgLoadError({
  title,
  error,
  onRetry,
}: {
  readonly title: string;
  readonly error: unknown;
  readonly onRetry?: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const status = error instanceof ApiClientError ? error.status : undefined;
  return (
    <Alert variant='destructive'>
      <AlertCircleIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{t(failureTextKey(status))}</AlertDescription>
      {onRetry && status !== 403 ? (
        <AlertAction>
          <Button variant='outline' size='sm' onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}

/** Stands in for a list whose first read failed: why, and Retry (none for 403, which retrying cannot fix). */
export function AgListError({
  title,
  failure,
  density,
}: {
  readonly title: string;
  readonly failure: FirstLoadFailure;
  readonly density?: ListPlaceholderDensity;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const status =
    failure.error instanceof ApiClientError ? failure.error.status : undefined;
  return (
    <ListError
      density={density}
      title={title}
      description={t(failureTextKey(status))}
      onRetry={status === 403 ? undefined : failure.retry}
      retrying={failure.retrying}
    />
  );
}

/** The heading of a settings tab section: title, one sentence, and actions on the right. */
export function SectionHeading({
  id,
  title,
  description,
  actions,
}: {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly actions?: ReactNode;
}): ReactElement {
  return (
    <div className='flex flex-wrap items-end justify-between gap-3'>
      <div className='min-w-0'>
        <h2 id={id} className='font-heading text-sm font-semibold'>
          {title}
        </h2>
        {description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className='flex shrink-0 items-center gap-2'>{actions}</div>
      ) : null}
    </div>
  );
}
