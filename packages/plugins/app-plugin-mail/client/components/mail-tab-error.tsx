import { useTranslation } from '@nocobase/i18n/client';
import { RotateCw, TriangleAlert } from 'lucide-react';
import type { ReactElement } from 'react';

import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Button } from './ui/button.js';

/** A request of one tab failed: why, and a retry that loads only that request again. */
export function TabError({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div
      className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive'
      role='alert'
    >
      <span className='flex min-w-0 items-start gap-2'>
        <TriangleAlert aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
        {message}
      </span>
      <Button onClick={onRetry} size='sm' variant='outline'>
        <RotateCw aria-hidden='true' />
        {t('pages.settings.retry', { defaultValue: 'Retry' })}
      </Button>
    </div>
  );
}
