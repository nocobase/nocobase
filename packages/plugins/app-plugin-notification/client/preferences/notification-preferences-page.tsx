import {
  resolveNotificationText,
  useNotificationPreferences,
  NotificationPreferenceTable,
  LoadState,
} from '@nocobase/app-plugin-notification/client/page-kit';

import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export function NotificationPreferencesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const { loaded, reload, view, saving, error, toggle, sections } =
    useNotificationPreferences(t);
  return (
    <div className='w-full min-w-0 space-y-6 p-4 sm:p-6'>
      <header className='space-y-1'>
        <h1 className='text-xl font-semibold'>{t('preferences.title')}</h1>
        <p className='text-sm text-muted-foreground'>
          {t('preferences.description')}
        </p>
      </header>
      {!view ? (
        <LoadState
          loaded={loaded as Exclude<typeof loaded, { state: 'ready' }>}
          onRetry={reload}
        />
      ) : view.kinds.length ? (
        <NotificationPreferenceTable
          view={view}
          saving={saving}
          error={error}
          toggle={toggle}
          t={t}
          text={(value) => resolveNotificationText(t, value)}
        />
      ) : (
        <p
          role='status'
          className='rounded-lg border p-8 text-center text-sm text-muted-foreground'
        >
          {t('preferences.empty')}
        </p>
      )}
      {sections.map((section) => (
        <section.component key={section.key} />
      ))}
    </div>
  );
}
export default NotificationPreferencesPage;
