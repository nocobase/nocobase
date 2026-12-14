import { useTranslation } from '@nocobase/i18n/client';
import {
  useFileStorage,
  useFileStorageNavigation,
  useStorageUsageTranslations,
  FileStorageStatus,
  FileStorageOverview,
  FileStorageDiskDetail,
  FileStorageRefreshButton,
  FileStorageConfigLink,
} from '@nocobase/app-plugin-file/client/page-kit';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

import type { ReactElement } from 'react';

export default function FileStoragePage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-file');
  const storage = useFileStorage();
  const { disk, tab, selectTab } = useFileStorageNavigation(t);
  useStorageUsageTranslations(storage.data);
  const locale = i18n.language || 'en-US';
  // A disk's details render their own header: while they load, the list's header is not shown in their place.
  if (disk !== null) {
    return (
      <PageContainer>
        {storage.data ? (
          <FileStorageDiskDetail
            name={disk}
            view={storage.data}
            check={storage.check}
            t={t}
            locale={locale}
            onReload={storage.reload}
            reloading={storage.loading}
            reloadError={storage.error}
          />
        ) : (
          <FileStorageStatus storage={storage} t={t} />
        )}
      </PageContainer>
    );
  }
  return (
    <PageContainer>
      <PageHeader
        title={t('storage.title')}
        description={t('storage.description')}
        actions={
          <>
            <FileStorageConfigLink section='drive'>
              {t('configForms.links.configure')}
            </FileStorageConfigLink>
            {storage.data ? (
              <FileStorageRefreshButton
                onReload={storage.reload}
                reloading={storage.loading}
                t={t}
              />
            ) : null}
          </>
        }
      />
      {storage.data ? (
        <FileStorageOverview
          view={storage.data}
          tab={tab}
          selectTab={selectTab}
          t={t}
          locale={locale}
          check={storage.check}
          reloadError={storage.error}
        />
      ) : (
        <FileStorageStatus storage={storage} t={t} />
      )}
    </PageContainer>
  );
}
