import {
  MailWorkspaceView,
  useMailAccountsHref,
} from '@nocobase/app-plugin-mail/client/mail-workspace';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Composes the Mail workspace with a link to personal settings when registered. */
export default function MailPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  return <MailWorkspaceView t={t} accountsHref={useMailAccountsHref()} />;
}
