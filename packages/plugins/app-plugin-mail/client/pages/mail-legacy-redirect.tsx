import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

/**
 * The page of one of the Mail workspace's former addresses, `/mail`, `/mail/team` or `/mail/accounts`: it replaces the
 * address with `to`, the page that took its place, keeping the query and hash, so bookmarks and OAuth return addresses
 * such as `MAIL_OAUTH_RETURN_URL=/mail/accounts` still land there with the `mailAuthorization` result.
 */
export function createMailLegacyRedirect(to: string): () => ReactElement {
  return function MailLegacyRedirect(): ReactElement {
    const { search, hash } = useLocation();
    return <Navigate replace to={{ pathname: to, search, hash }} />;
  };
}
