import type { ReactElement, ReactNode } from 'react';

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
  if (error)
    return (
      <Alert variant='destructive'>
        <AlertTitle>{errorTitle}</AlertTitle>
        <AlertDescription className='flex flex-wrap items-center gap-2'>
          <span>{messageOf(error)}</span>
          <Button size='sm' variant='outline' onClick={onRetry}>
            {retryLabel}
          </Button>
        </AlertDescription>
      </Alert>
    );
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

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === 'string' ? error : '';
}
