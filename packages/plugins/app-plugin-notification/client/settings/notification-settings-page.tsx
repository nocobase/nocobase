import { NotificationSettingsContent } from '@nocobase/app-plugin-notification/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Compose the NotificationSettingsPage route. */
export function NotificationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  return <NotificationSettingsContent t={t} />;
}
export default NotificationSettingsPage;
