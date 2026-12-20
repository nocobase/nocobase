import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/**
 * The former personal settings address of My mailboxes, `/me/mail`: it moves to Mail settings in the Mail workspace,
 * keeping the query and hash, so an OAuth return address such as `MAIL_OAUTH_RETURN_URL=/me/mail` still reports its
 * result there.
 */
export default function MailAccountsLegacyPage(): ReactElement {
  const { search, hash } = useLocation();
  return <Navigate replace to={`/mail/accounts${search}${hash}`} />;
}
