/** What the administration lists show when a read fails: before anything loaded, and beside the rows already there. */
import { ListError } from '@nocobase/app-client';
import { AlertCircle } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { errorMessage, errorStatus } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';

interface FailureProps {
  readonly title: string;
  readonly error: unknown;
  readonly retry: () => void;
  readonly retrying: boolean;
}

/** Stands in for a list whose first read failed: why, and Retry (none for 403, which retrying cannot fix). */
export function ListLoadFailed({
  title,
  error,
  retry,
  retrying,
}: FailureProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <ListError
      title={title}
      description={errorMessage(t, error)}
      onRetry={errorStatus(error) === 403 ? undefined : retry}
      retrying={retrying}
    />
  );
}

/** A failed refresh above the rows it kept. */
export function ListRefreshFailed({
  title,
  error,
  retry,
  retrying,
}: FailureProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Alert variant='destructive'>
      <AlertCircle aria-hidden='true' />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{errorMessage(t, error)}</AlertDescription>
      <AlertAction>
        <Button variant='outline' size='sm' disabled={retrying} onClick={retry}>
          {t('center.list.retry')}
        </Button>
      </AlertAction>
    </Alert>
  );
}
