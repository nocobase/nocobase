import { useClientApplication } from '@nocobase/app-client';

import { MAIL_ACCOUNTS_PAGE_PATH } from '../../shared/paths.js';

/** Returns the personal Mail accounts path when the application has registered that page. */
export function useMailAccountsHref(): string | undefined {
  const { routes } = useClientApplication().runtime;
  const hasAccountsPage = routes.some(function visit(route): boolean {
    return (
      route.id === '@nocobase/app-plugin-mail:mailAccounts' ||
      !!route.children?.some(visit)
    );
  });
  return hasAccountsPage ? MAIL_ACCOUNTS_PAGE_PATH : undefined;
}
