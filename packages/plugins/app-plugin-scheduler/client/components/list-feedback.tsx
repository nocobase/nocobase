import {
  ApiClientError,
  ListError,
  type ListPlaceholderDensity,
} from '@nocobase/app-client';
import type { ReactElement, ReactNode } from 'react';

import { errorText } from '../lib/error-text.js';
import { useSchedulerTranslation } from '../lib/i18n.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';

/** Whether sending the request again can help: not while the reader is signed out or denied, or the record is gone. */
function retryable(error: unknown): boolean {
  return !(
    error instanceof ApiClientError && [401, 403, 404].includes(error.status)
  );
}

/**
 * What a list shows besides its rows: an error with a retry, a loading line, or an empty message. An error takes the
 * list's place, unless `keepsRows` says rows stay below it.
 */
export function ListFeedback({
  error,
  errorTitle,
  retryLabel,
  onRetry,
  retrying,
  density,
  keepsRows = false,
  loading,
  loadingLabel,
  empty,
  emptyLabel,
}: {
  readonly error?: unknown;
  readonly errorTitle: string;
  readonly retryLabel: string;
  readonly onRetry: () => void;
  /** The retry is in flight. */
  readonly retrying?: boolean;
  /** `page` (the default) in place of a page's list, `inline` inside a section of a page. */
  readonly density?: ListPlaceholderDensity;
  /** Rows read before are still shown, so the error is a notice above them. */
  readonly keepsRows?: boolean;
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  readonly empty?: boolean;
  readonly emptyLabel?: ReactNode;
}): ReactElement | null {
  const { t } = useSchedulerTranslation();
  if (error) {
    const reason = errorText(t, error);
    if (!keepsRows)
      return (
        <ListError
          density={density}
          title={errorTitle}
          description={reason}
          onRetry={retryable(error) ? onRetry : undefined}
          retrying={retrying}
        />
      );
    return (
      <Alert variant='destructive'>
        <AlertTitle>{errorTitle}</AlertTitle>
        <AlertDescription className='flex flex-wrap items-center gap-2'>
          {reason ? <span>{reason}</span> : null}
          {retryable(error) ? (
            <Button
              size='sm'
              variant='outline'
              disabled={retrying}
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          ) : null}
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
