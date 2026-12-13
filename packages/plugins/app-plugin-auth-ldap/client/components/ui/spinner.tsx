import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Loader2Icon } from 'lucide-react';

import { AUTH_LDAP_NAMESPACE } from '../../namespace.js';

function Spinner(inputProps: React.ComponentProps<'svg'>): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const { className, ...props } = inputProps;

  return (
    <Loader2Icon
      data-slot='spinner'
      role='status'
      aria-label={t('settings.loading')}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
