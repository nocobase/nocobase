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
/**
 * The former single sign-on guide (`/settings/authentication/sso`), which only leads back to the Authentication page now
 * that providers are added there. The id and the route stay for the time being, for whoever overrides the page.
 */
export const AUTHENTICATION_SSO_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationSsoGuide`;
/** The guide to turning on two-factor authentication (`/settings/authentication/two-factor`). */
export const AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationTwoFactorGuide`;
/** The guide to turning on passkeys (`/settings/authentication/passkey`). */
export const AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationPasskeyGuide`;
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
      children: [
        {
          name: 'authenticationSsoGuide',
          path: 'sso',
          presentation: { kind: 'child-page' },
          breadcrumb: { title: 'sso.breadcrumb' },
          componentLoader: () => import('./pages/sso-guide-page.js'),
        },
        {
          name: 'authenticationTwoFactorGuide',
          path: 'two-factor',
          presentation: { kind: 'child-page' },
          breadcrumb: { title: 'guide.twoFactor.title' },
          componentLoader: () => import('./pages/two-factor-guide-page.js'),
        },
        {
          name: 'authenticationPasskeyGuide',
          path: 'passkey',
          presentation: { kind: 'child-page' },
          breadcrumb: { title: 'guide.passkey.title' },
          componentLoader: () => import('./pages/passkey-guide-page.js'),
        },
      ],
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
