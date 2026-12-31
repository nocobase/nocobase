import {
  MAIL_ACCESS,
  MAIL_TEAM_PAGE_PATH,
  MailReadAccess,
} from '@nocobase/app-plugin-mail/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  MailWorkspaceView,
  useMailAccountsHref,
  useMailWorkspaceSearch,
} from '@nocobase/app-plugin-mail/client/mail-workspace';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Navigate, useOutlet } from 'react-router';

/**
 * The Mail workspace at `/mailboxes`, and the frame of the pages inside it (`/mailboxes/team`, `/mailboxes/accounts`).
 * Someone who may read Team mailboxes but not use Mail lands on Team mailboxes.
 */
export default function MailPage(): ReactElement {
  const outlet = useOutlet();
  const workspace = useCan(MAIL_ACCESS.workspace);
  const team = useCan(MAIL_ACCESS.teamView, {
    enabled: !outlet && !workspace.isPending && !workspace.can,
  });
  if (outlet) return outlet;
  if (!workspace.isPending && !workspace.can && team.can)
    return <Navigate replace to={MAIL_TEAM_PAGE_PATH} />;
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
