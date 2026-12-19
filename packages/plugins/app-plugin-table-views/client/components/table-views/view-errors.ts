import { ApiClientError, PendingSubmissionError } from '@nocobase/app-client';
import type { useTranslation } from '@nocobase/i18n/client';

type Translate = ReturnType<typeof useTranslation>['t'];

/** A failed view write, in words: permission, a vanished view, a refused field, or a generic failure. */
export function viewErrorMessage(error: unknown, t: Translate): string {
  // The previous attempt's answer was lost: only the same request may be retried until its outcome is known.
  if (error instanceof PendingSubmissionError)
    return t('tableViews.errors.pending');
  if (error instanceof ApiClientError) {
    if (error.status === 403) return t('tableViews.errors.forbidden');
    if (error.status === 404) return t('tableViews.errors.notFound');
    if (error.reason === 'TABLE_VIEW_FIELD_NOT_ALLOWED')
      return t('tableViews.errors.fieldNotAllowed');
  }
  return t('tableViews.errors.failed');
}
