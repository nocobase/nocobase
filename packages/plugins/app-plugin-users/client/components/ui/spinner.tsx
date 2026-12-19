import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';

import { USERS_NAMESPACE } from '../../namespace.js';
import { BrandLoadingMark } from '../brand-loading-mark.js';

/** The shadcn Spinner API on the application's brand indicator, as page and startup loading show it. */
function Spinner({
  className,
  ...props
}: ComponentPropsWithoutRef<'svg'>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <BrandLoadingMark
      data-slot='spinner'
      role='status'
      aria-hidden={undefined}
      aria-label={t('page.loading', { defaultValue: 'Loading' })}
      className={cn('size-5 text-current', className)}
      {...props}
    />
  );
}

export { Spinner };
