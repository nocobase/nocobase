import type { ReactElement, ReactNode } from 'react';

import { errorText } from '../lib/error-text.js';
import { useSchedulerTranslation } from '../lib/i18n.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';

/**
 * What a list shows besides its rows: an error with a retry, a loading line, or an empty message. Renders nothing
 * while rows are shown.
 */
export function ListFeedback({
  error,
  errorTitle,
  retryLabel,
  onRetry,
  loading,
  loadingLabel,
  empty,
  emptyLabel,
}: {
  readonly error?: unknown;
  readonly errorTitle: string;
  readonly retryLabel: string;
  readonly onRetry: () => void;
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  readonly empty?: boolean;
  readonly emptyLabel?: ReactNode;
}): ReactElement | null {
  const { t } = useSchedulerTranslation();
  if (error) {
    const reason = errorText(t, error);
    return (
      <Alert variant='destructive'>
        <AlertTitle>{errorTitle}</AlertTitle>
        <AlertDescription className='flex flex-wrap items-center gap-2'>
          {reason ? <span>{reason}</span> : null}
          <Button size='sm' variant='outline' onClick={onRetry}>
            {retryLabel}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (loading && loadingLabel)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {loadingLabel}
      </p>
    );
  if (empty && emptyLabel)
    return (
      <p className='py-8 text-center text-sm text-muted-foreground'>
        {emptyLabel}
      </p>
    );
  return null;
}
