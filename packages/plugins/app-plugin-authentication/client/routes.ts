import {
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
/** The single sign-on guide it links to (`/settings/authentication/sso`). */
export const AUTHENTICATION_SSO_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationSsoGuide`;
/** The guide to turning on two-factor authentication (`/settings/authentication/two-factor`). */
export const AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationTwoFactorGuide`;
/** The guide to turning on passkeys (`/settings/authentication/passkey`). */
export const AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID: string = `${PACKAGE}:authenticationPasskeyGuide`;
/** Personal settings › Account › Account and security (`/me/security`). */
export const ACCOUNT_SECURITY_ROUTE_ID: string = `${PACKAGE}:accountSecurity`;

/** The settings item `GET /api/authentication/settings` requires; the authorization plugin declares it. */
const readSettings = {
  resource: { type: 'settings', id: 'authentication.settings' },
  action: 'read',
} as const;

/**
 * The read-only Authentication page in the built-in Accounts category, for whoever may read the
 * `authentication.settings` settings item, with its guides as child pages that cover it and keep it in their
 * breadcrumb. An application replaces either page through `routeComponentOverrides` with the route ids above; a
 * replacement of the Authentication page renders an `<Outlet />` for the guides.
 */
export const systemSettingsRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'authenticationSettings',
      path: '/authentication',
      authz: readSettings,
      navigation: {
        title: 'settings.title',
        description: 'settings.navigationDescription',
        icon: LogInIcon,
        order: 150,
      },
      breadcrumb: { title: 'settings.title' },
      componentLoader: () => import('./pages/authentication-settings-page.js'),
      children: [
        {
          name: 'authenticationSsoGuide',
          path: 'sso',
          breadcrumb: { title: 'sso.breadcrumb' },
          presentation: { kind: 'child-page' },
          componentLoader: () => import('./pages/sso-guide-page.js'),
        },
        {
          name: 'authenticationTwoFactorGuide',
          path: 'two-factor',
          breadcrumb: { title: 'guide.twoFactor.title' },
          presentation: { kind: 'child-page' },
          componentLoader: () => import('./pages/two-factor-guide-page.js'),
        },
        {
          name: 'authenticationPasskeyGuide',
          path: 'passkey',
          breadcrumb: { title: 'guide.passkey.title' },
          presentation: { kind: 'child-page' },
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
