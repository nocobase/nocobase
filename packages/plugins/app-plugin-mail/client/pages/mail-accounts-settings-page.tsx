import {
  MailAccountsSettingsView,
  useMailAccountsSettings,
} from '@nocobase/app-plugin-mail/client/mail-accounts-settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Composes the default Mail Accounts Settings page. */
export default function MailAccountsSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  const state = useMailAccountsSettings();
  return <MailAccountsSettingsView t={t} state={state} />;
}
