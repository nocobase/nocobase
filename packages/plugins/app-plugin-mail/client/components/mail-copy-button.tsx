import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Check, Copy } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Button } from './ui/button.js';

/** How long a copy button says "Copied" before it reads "Copy" again. */
export const COPIED_RESET_MS = 1500;

/** A button that copies `value` and says so for a moment. */
export function CopyButton({
  value,
  label,
  className,
}: {
  readonly value: string;
  /** What is copied, for assistive technology, such as "Copy OAuth redirect URL". */
  readonly label?: string;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      aria-label={label}
      className={className}
      onClick={() => {
        void copyText(value).then((done) => setCopied(done));
      }}
      size='sm'
      variant='outline'
    >
      {copied ? (
        <Check aria-hidden='true' className='size-4' />
      ) : (
        <Copy aria-hidden='true' className='size-4' />
      )}
      <span aria-live='polite'>
        {copied
          ? t('pages.settings.copied', { defaultValue: 'Copied' })
          : t('pages.settings.copy', { defaultValue: 'Copy' })}
      </span>
    </Button>
  );
}
