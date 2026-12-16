import { cn } from 'cn';
import type { ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { Spinner } from '../components/ui/spinner.js';
import { useBusinessTranslation } from './i18n.js';
import type { DepartmentQueryError } from './types.js';

/** The sentence for a failed department read; the server's message is never shown. */
export function useDepartmentErrorText(): (
  error: DepartmentQueryError,
) => string {
  const { t } = useBusinessTranslation();
  return (error) =>
    error.kind === 'forbidden'
      ? t('business.forbidden')
      : error.kind === 'busy'
        ? t('business.busy')
        : error.kind === 'unauthenticated'
          ? t('business.signedOut')
          : t('business.failed');
}

/** Loading, failure with retry, or an empty result, inside a department list. */
export function DepartmentNotice({
  loading,
  error,
  empty,
  onRetry,
  className,
}: {
  readonly loading?: boolean;
  readonly error?: DepartmentQueryError | null;
  readonly empty?: string;
  readonly onRetry?: () => void;
  readonly className?: string;
}): ReactElement | null {
  const { t } = useBusinessTranslation();
  const errorText = useDepartmentErrorText();
  if (error)
    return (
      <div
        role='alert'
        className={cn(
          'flex flex-col items-start gap-2 p-3 text-sm text-muted-foreground',
          className,
        )}
      >
        <span>{errorText(error)}</span>
        {/* Only a busy organization or a failed request can succeed again unchanged. A refused or signed-out read
            waits for the user or session to change, and an invalid one for the caller to be fixed. */}
        {onRetry && (error.kind === 'busy' || error.kind === 'failed') ? (
          <Button type='button' size='sm' variant='outline' onClick={onRetry}>
            {t('business.retry')}
          </Button>
        ) : null}
      </div>
    );
  if (loading)
    return (
      <div
        role='status'
        className={cn(
          'flex items-center gap-2 p-3 text-sm text-muted-foreground',
          className,
        )}
      >
        <Spinner className='size-4' />
        {t('business.loading')}
      </div>
    );
  if (empty)
    return (
      <p
        role='status'
        className={cn('p-3 text-sm text-muted-foreground', className)}
      >
        {empty}
      </p>
    );
  return null;
}
