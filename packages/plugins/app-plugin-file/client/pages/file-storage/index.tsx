import { useTranslation } from '@nocobase/i18n/client';
import {
  useFileStorage,
  useDiskActions,
  useFileStorageChecks,
  useFileStorageNavigation,
  useStorageUsageTranslations,
  FileStorageAddDiskButton,
  FileStorageCheckAllButton,
  FileStorageStatus,
  FileStorageOverview,
  FileStorageDiskDetail,
  FileStorageRefreshButton,
} from '@nocobase/app-plugin-file/client/page-kit';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

import type { ReactElement } from 'react';

export default function FileStoragePage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-file');
  const storage = useFileStorage();
  const navigation = useFileStorageNavigation(t);
  const { disk } = navigation;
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
    <FileStorageList
      storage={storage}
      navigation={navigation}
      t={t}
      locale={locale}
    />
  );
}

/** The two lists. A component of its own, so opening a disk's details drops what the list's checks showed. */
function FileStorageList({
  storage,
  navigation: { tab, selectTab },
  t,
  locale,
}: {
  readonly storage: ReturnType<typeof useFileStorage>;
  readonly navigation: ReturnType<typeof useFileStorageNavigation>;
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly locale: string;
}): ReactElement {
  const checks = useFileStorageChecks(storage.check, t);
  const diskActions = useDiskActions({
    view: storage.data,
    reload: storage.reload,
    t,
    locale,
  });
  return (
    <PageContainer>
      <PageHeader
        title={t('storage.title')}
        description={t('storage.description')}
        actions={
          storage.data ? (
            <>
              {tab === 'disks' ? (
                <>
                  <FileStorageCheckAllButton
                    view={storage.data}
                    checks={checks}
                    t={t}
                  />
                  <FileStorageAddDiskButton
                    view={storage.data}
                    actions={diskActions}
                    t={t}
                  />
                </>
              ) : null}
              <FileStorageRefreshButton
                onReload={storage.reload}
                reloading={storage.loading}
                t={t}
              />
            </>
          ) : null
        }
      />
      {storage.data ? (
        <FileStorageOverview
          view={storage.data}
          tab={tab}
          selectTab={selectTab}
          t={t}
          locale={locale}
          checks={checks}
          diskActions={diskActions}
          reloadError={storage.error}
        />
      ) : (
        <FileStorageStatus storage={storage} t={t} />
      )}
      {diskActions.dialogs}
    </PageContainer>
  );
}
