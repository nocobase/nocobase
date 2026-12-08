import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { AuthenticationSettingsContent } from '@nocobase/app-plugin-authentication/client/page-parts/authentication-settings-page';

/** Composes the authentication settings page. */
export default function AuthenticationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  return <AuthenticationSettingsContent t={t} />;
}
