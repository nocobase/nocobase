/**
 * The part the three member dialogs share: what a save would change, listed under "After saving", and the warnings
 * beside it, both as one sentence per line. A refusal lists every problem the server named.
 */
import { ApiClientError } from '@nocobase/app-client';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { useErrorMessage, useOrganizationTranslation } from '../lib/i18n.js';
import { ErrorAlert } from './dialogs.js';
import { Alert, AlertDescription } from './ui/alert.js';

export function ChangePreview({
  changes,
  warnings = [],
}: {
  readonly changes: readonly string[];
  readonly warnings?: readonly string[];
}): ReactElement | null {
  const { t } = useOrganizationTranslation();
  if (!changes.length && !warnings.length) return null;
  return (
    <div className='grid gap-2' aria-live='polite'>
      {changes.length ? (
        <div className='rounded-lg bg-muted/60 px-3 py-2 text-sm'>
          <p className='font-medium'>{t('changes.after')}</p>
          <ul className='mt-1 list-disc space-y-0.5 pl-5'>
            {changes.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {warnings.length ? (
        <Alert className='border-amber-500/60 text-amber-900 dark:text-amber-200'>
          <TriangleAlertIcon />
          <AlertDescription className='text-inherit'>
            <ul className='list-disc space-y-0.5 pl-4'>
              {warnings.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

/** A refused change: the translated reason, and for a validation failure every problem the server listed. */
export function ChangeError({
  error,
}: {
  readonly error: unknown;
}): ReactElement {
  const message = useErrorMessage();
  const payload =
    error instanceof ApiClientError
      ? (error.payload as {
          error?: { metadata?: { problems?: { message?: unknown }[] } };
        } | null)
      : undefined;
  const problems = (payload?.error?.metadata?.problems ?? []).flatMap(
    (problem) => (typeof problem.message === 'string' ? [problem.message] : []),
  );
  return (
    <div className='grid gap-1'>
      <ErrorAlert message={message(error)} />
      {problems.length ? (
        <ul className='list-disc pl-5 text-sm text-destructive'>
          {problems.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
