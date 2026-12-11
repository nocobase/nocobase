import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  resolveNotificationText,
  useNotificationPreferences,
  NotificationPreferenceTable,
  NotificationReceiveMethods,
  LoadState,
} from '@nocobase/app-plugin-notification/client/page-kit';

import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export function NotificationPreferencesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const { loaded, reload, view, saving, toggle, sections } =
    useNotificationPreferences(t);
  return (
    <PageContainer>
      <PageHeader
        title={t('preferences.title')}
        description={t('preferences.description')}
      />
      {loaded.state !== 'ready' || !view ? (
        <LoadState
          loaded={loaded as Exclude<typeof loaded, { state: 'ready' }>}
          onRetry={reload}
          scope='preferences'
        />
      ) : (
        <>
          <NotificationReceiveMethods view={view} />
          <NotificationPreferenceTable
            view={view}
            saving={saving}
            toggle={toggle}
            t={t}
            text={(value) => resolveNotificationText(t, value)}
          />
          {sections.map((section) => (
            <section.component key={section.key} />
          ))}
        </>
      )}
    </PageContainer>
  );
}
export default NotificationPreferencesPage;
