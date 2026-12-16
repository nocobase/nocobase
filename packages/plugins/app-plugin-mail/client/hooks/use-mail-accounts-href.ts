import { useClientApplication } from '@nocobase/app-client';

import {
  MAIL_ACCOUNTS_PAGE_PATH,
  MAIL_PAGE_PATH,
  MAIL_SETTINGS_PAGE_PATH,
} from '../../shared/paths.js';

type MailPageName = 'mail' | 'mailAccounts' | 'mailSettings';

const PAGE_PATHS: Readonly<Record<MailPageName, string>> = {
  mail: MAIL_PAGE_PATH,
  mailAccounts: MAIL_ACCOUNTS_PAGE_PATH,
  mailSettings: MAIL_SETTINGS_PAGE_PATH,
};

/** Returns the path of one of the plugin's pages when the application has registered it. */
export function useMailPageHref(name: MailPageName): string | undefined {
  const { routes } = useClientApplication().runtime;
  const registered = routes.some(function visit(route): boolean {
    return (
      route.id === `@nocobase/app-plugin-mail:${name}` ||
      !!route.children?.some(visit)
    );
  });
  return registered ? PAGE_PATHS[name] : undefined;
}

/** Returns the personal Mail accounts path when the application has registered that page. */
export function useMailAccountsHref(): string | undefined {
  return useMailPageHref('mailAccounts');
}
