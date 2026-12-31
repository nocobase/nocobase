import {
  MailAccountsView,
  type MailAccountsPageProps,
} from '@nocobase/app-plugin-mail/client/mail-accounts';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export type { MailAccountsPageProps } from '@nocobase/app-plugin-mail/client/mail-accounts';

/** Composes the default Mail Accounts page. */
export default function MailAccountsPage(
  props: MailAccountsPageProps = {},
): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  return <MailAccountsView {...props} t={t} />;
}
