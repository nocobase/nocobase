import { copyText, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { CopyIcon, ExternalLinkIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from './ui/button.js';

import { INTEGRATIONS_NS } from '../constants.js';

export interface IntegrationCopyFieldProps {
  /** The text shown and copied, such as a webhook address or an invite link. */
  readonly value: string;
  /** What the value is, named on its Copy and Open buttons for a screen reader. */
  readonly label: string;
  /** Adds an Open button that opens the value in a new tab, for a link the person follows. */
  readonly openable?: boolean;
}

/**
 * A read-only value to copy, for a connection's addresses and links: monospaced on a muted block, so a long URL reads
 * as a value rather than a link to click. It keeps to one line, cut short with an ellipsis where it does not fit and
 * shown whole on hover; Copy copies all of it, and a click selects all of it.
 */
export function IntegrationCopyField({
  value,
  label,
  openable = false,
}: IntegrationCopyFieldProps): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const toaster = useToaster();
  return (
    <div className='flex items-center gap-2'>
      <code
        title={value}
        className='min-w-0 flex-1 truncate rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs leading-5 select-all'
      >
        {value}
      </code>
      <Button
        type='button'
        variant='outline'
        aria-label={`${t('copyField.copy')} ${label}`}
        onClick={() =>
          void copyText(value).then((copied) => {
            if (copied)
              toaster.show({ type: 'success', title: t('copyField.copied') });
          })
        }
      >
        <CopyIcon data-icon='inline-start' />
        {t('copyField.copy')}
      </Button>
      {openable ? (
        <Button
          type='button'
          variant='outline'
          aria-label={`${t('copyField.open')} ${label}`}
          onClick={() => window.open(value, '_blank', 'noopener,noreferrer')}
        >
          <ExternalLinkIcon data-icon='inline-start' />
          {t('copyField.open')}
        </Button>
      ) : null}
    </div>
  );
}
