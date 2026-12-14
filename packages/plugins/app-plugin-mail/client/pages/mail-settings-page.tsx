import { MailReadAccess } from '@nocobase/app-plugin-mail/client';
import {
  MailSettingsView,
  useMailSettings,
} from '@nocobase/app-plugin-mail/client/mail-settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Composes the default Mail Settings page. */
export default function MailSettingsPage(): ReactElement {
  return (
    <MailReadAccess action='settingsRead'>
      <Content />
    </MailReadAccess>
  );
}

function Content(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  const state = useMailSettings(t);
  return <MailSettingsView t={t} state={state} />;
}
