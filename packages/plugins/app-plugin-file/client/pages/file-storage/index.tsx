import { useTranslation } from '@nocobase/i18n/client';
import {
  useFileStorage,
  useFileStorageNavigation,
  useStorageUsageTranslations,
  FileStorageStatus,
  FileStorageOverview,
  FileStorageDiskDetail,
} from '@nocobase/app-plugin-file/client/page-kit';

import type { ReactElement } from 'react';

export default function FileStoragePage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-file');
  const storage = useFileStorage();
  const { disk, tab, selectTab } = useFileStorageNavigation(t);
  useStorageUsageTranslations(storage.data);
  const locale = i18n.language || 'en-US';
  if (storage.data && disk !== null) {
    return (
      <section className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
        <FileStorageDiskDetail
          name={disk}
          view={storage.data}
          check={storage.check}
          t={t}
          locale={locale}
        />
      </section>
    );
  }
  return (
    <section className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header className='space-y-1'>
        <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
          {t('storage.title')}
        </h1>
        <p className='max-w-4xl text-sm leading-6 text-muted-foreground'>
          {t('storage.description')}
        </p>
      </header>
      {storage.data ? (
        <FileStorageOverview
          view={storage.data}
          tab={tab}
          selectTab={selectTab}
          t={t}
          locale={locale}
        />
      ) : (
        <FileStorageStatus storage={storage} t={t} />
      )}
    </section>
  );
}
