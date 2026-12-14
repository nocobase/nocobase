import { MailReadAccess } from '@nocobase/app-plugin-mail/client';
import {
  MailWorkspaceView,
  useMailAccountsHref,
  useMailWorkspaceSearch,
} from '@nocobase/app-plugin-mail/client/mail-workspace';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Composes the Mail workspace with a link to personal settings when registered. */
export default function MailPage(): ReactElement {
  return (
    <MailReadAccess action='workspace'>
      <Content />
    </MailReadAccess>
  );
}

function Content(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  const accountsHref = useMailAccountsHref();
  const search = useMailWorkspaceSearch();
  return (
    <MailWorkspaceView t={t} accountsHref={accountsHref} search={search} />
  );
}
