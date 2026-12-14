import { useTranslation } from '@nocobase/i18n/client';
import { RotateCw } from 'lucide-react';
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
      className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive'
      role='alert'
    >
      <span className='min-w-0'>{message}</span>
      <Button onClick={onRetry} size='sm' variant='outline'>
        <RotateCw aria-hidden='true' className='size-4' />
        {t('pages.settings.retry', { defaultValue: 'Retry' })}
      </Button>
    </div>
  );
}
