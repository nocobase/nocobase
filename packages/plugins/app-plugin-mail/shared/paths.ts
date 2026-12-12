/** The personal settings page where each person connects their mailboxes (route `mailAccounts`). */
export const MAIL_ACCOUNTS_PAGE_PATH = '/me/mail';
/**
 * The parameter of the accounts page that opens Connect account with a service chosen, as `<type>:<name>`, such as
 * `gmail:google`. The page drops it from the address once it has read it.
 */
export const MAIL_ACCOUNTS_CONNECT_PARAM = 'connect';

/** The accounts page with Connect account open on one service. */
export function mailAccountsConnectPath(provider: {
  readonly type: string;
  readonly name: string;
}): string {
  const search = new URLSearchParams({
    [MAIL_ACCOUNTS_CONNECT_PARAM]: `${provider.type}:${provider.name}`,
  });
  return `${MAIL_ACCOUNTS_PAGE_PATH}?${search.toString()}`;
}
/** The Mail settings page (route `mailSettings`). */
export const MAIL_SETTINGS_PAGE_PATH = '/settings/mail';
