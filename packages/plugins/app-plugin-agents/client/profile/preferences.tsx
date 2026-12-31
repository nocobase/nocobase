/**
 * What the person's own preference rows share: their control column, a loading placeholder a screen reader announces,
 * and the note a failed background refresh leaves beside content that is still shown.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { cn } from 'cn';
import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { Button } from '../components/ui/button.js';
import { Skeleton } from '../components/ui/skeleton.js';

/** A placeholder shaped like what loads, announced as loading. */
export function LoadingSkeleton({
  className,
}: {
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  return (
    <div role='status' aria-busy='true' aria-live='polite'>
      <Skeleton aria-hidden='true' className={className} />
      <span className='sr-only'>{t('common.loading')}</span>
    </div>
  );
}

/** A refresh failed while what loaded before is still shown: a quiet note and a retry, not an error in its place. */
export function RefreshFailed({
  onRetry,
  className,
}: {
  readonly onRetry: () => void;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  return (
    <p
      role='status'
      className={cn(
        'flex flex-wrap items-center gap-1 text-xs text-muted-foreground',
        className,
      )}
      data-testid='refresh-failed'
    >
      {t('me.refreshFailed')}
      <Button variant='link' className='h-auto p-0 text-xs' onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </p>
  );
}

/**
 * A preference row's control column: below the label in a narrow `FieldGroup`, a fixed width beside it in a wide one.
 */
export function PreferenceControl({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='flex min-w-0 flex-col gap-1.5 @md/field-group:shrink-0 @md/field-group:basis-64'>
      {children}
    </div>
  );
}
