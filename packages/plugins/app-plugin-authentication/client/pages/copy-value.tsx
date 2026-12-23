import { copyText, useToaster } from '@nocobase/app-client';
import { CopyIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { useAuthenticationTranslation } from './i18n.js';

/** A value to carry somewhere else, with a button that copies it. */
export function CopyValue({
  value,
  label,
}: {
  readonly value: string;
  /** Names the value for the button's accessible name. */
  readonly label: string;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const toaster = useToaster();
  return (
    <div className='flex items-center gap-2'>
      <code className='min-w-0 flex-1 rounded-lg bg-muted px-2.5 py-1.5 text-xs break-all'>
        {value}
      </code>
      <Button
        size='sm'
        variant='outline'
        aria-label={t('authenticatorUi.copy', { name: label })}
        onClick={(event) => {
          // Inside a dialog the fallback for plain HTTP needs an element of that dialog.
          const container = event.currentTarget.parentElement ?? undefined;
          void copyText(value, { container }).then((copied) =>
            toaster.show(
              copied
                ? { type: 'success', title: t('authenticatorUi.copied') }
                : { type: 'error', title: t('authenticatorUi.copyFailed') },
            ),
          );
        }}
      >
        <CopyIcon aria-hidden />
      </Button>
    </div>
  );
}
