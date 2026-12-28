import {
  pageAccess,
  definePersonalSettingsRoutes,
  defineSystemSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { LockKeyholeIcon, LogInIcon } from 'lucide-react';

const PACKAGE = '@nocobase/app-plugin-authentication';

/** System settings › Accounts › Authentication (`/settings/authentication`). */
export const AUTHENTICATION_SETTINGS_ROUTE_ID: string = `${PACKAGE}:authenticationSettings`;
/** Personal settings › Account › Account and security (`/me/security`). */
export const ACCOUNT_SECURITY_ROUTE_ID: string = `${PACKAGE}:accountSecurity`;

export const systemSettingsRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'authenticationSettings',
      path: '/authentication',
      authz: pageAccess('settings.authentication'),
      navigation: {
        title: 'settings.title',
        description: 'settings.navigationDescription',
        icon: LogInIcon,
        order: 300,
      },
      breadcrumb: { title: 'settings.title' },
      componentLoader: () => import('./pages/authentication-settings-page.js'),
    },
  ]);

/** Account and security in the built-in personal Account category, open to every signed-in person. */
export const personalSettingsRoutes: AppClientRouteContribution =
  definePersonalSettingsRoutes([
    {
      parent: PERSONAL_SETTINGS_CATEGORIES.account,
      name: 'accountSecurity',
      path: '/security',
      navigation: {
        title: 'account.title',
        description: 'account.navigationDescription',
        icon: LockKeyholeIcon,
        order: 100,
      },
      breadcrumb: { title: 'account.title' },
      componentLoader: () => import('./pages/account-security-page.js'),
    },
  ]);
