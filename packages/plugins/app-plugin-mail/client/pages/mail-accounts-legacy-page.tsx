import { MAIL_ACCOUNTS_PAGE_PATH } from '@nocobase/app-plugin-mail/client';
import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/**
 * The former personal settings address of My mailboxes, `/me/mail`: it moves to Mail settings in the Mail workspace,
 * keeping the query and hash, so an OAuth return address such as `MAIL_OAUTH_RETURN_URL=/me/mail` still reports its
 * result there. An older link's `status` and `accountId` report it too.
 */
export default function MailAccountsLegacyPage(): ReactElement {
  const { search, hash } = useLocation();
  return (
    <Navigate
      replace
      to={{
        pathname: MAIL_ACCOUNTS_PAGE_PATH,
        search: legacyAuthorizationSearch(search),
        hash,
      }}
    />
  );
}

/**
 * Names an older link's authorization result, `status=success|failure` with `accountId`, as Mail settings reads it,
 * `mailAuthorization` with `mailAccountId`. Every other parameter stays as it is.
 */
function legacyAuthorizationSearch(search: string): string {
  const params = new URLSearchParams(search);
  const status = params.get('status');
  if (
    params.has('mailAuthorization') ||
    (status !== 'success' && status !== 'failure')
  )
    return search;
  params.delete('status');
  params.set('mailAuthorization', status);
  const accountId = params.get('accountId');
  if (accountId !== null) {
    params.delete('accountId');
    if (!params.has('mailAccountId')) params.set('mailAccountId', accountId);
  }
  const next = params.toString();
  return next ? `?${next}` : '';
}
