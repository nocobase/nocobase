import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** The page the request desk's primary action opens. */
export default function WorkspaceNew(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-routes-example');
  return (
    <section className='mx-auto flex w-full max-w-3xl flex-col gap-2 px-6 py-8'>
      <h1 className='text-2xl font-semibold'>{t('workspaceNew')}</h1>
      <p className='text-sm text-muted-foreground'>
        {t('workspaceNewDescription')}
      </p>
    </section>
  );
}
