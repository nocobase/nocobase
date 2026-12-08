import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { AccountSecurityContent } from '@nocobase/app-plugin-authentication/client/page-parts/account-security-page';

/** Composes the account security page. */
export default function AccountSecurityPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  return <AccountSecurityContent t={t} />;
}
