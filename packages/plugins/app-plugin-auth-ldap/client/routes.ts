import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

/** System settings › Accounts › Authentication › LDAP / Active Directory (`/settings/authentication/ldap`). */
export const LDAP_SETTINGS_ROUTE_ID: string =
  '@nocobase/app-plugin-auth-ldap:ldapSettings';

/**
 * The read-only LDAP page, linked from the LDAP row of the Authentication page, for whoever may read the
 * `authentication.settings` settings item, like its settings route. Its connection test needs the separate
 * `authLdap.directory` `testConnection` permission and is hidden without it.
 */
const routes: readonly AppClientRouteContribution[] = [
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'ldapSettings',
      path: '/authentication/ldap',
      authz: {
        resource: { type: 'settings', id: 'authentication.settings' },
        action: 'read',
      },
      breadcrumb: { title: 'settings.title' },
      componentLoader: () => import('./pages/ldap-settings-page.js'),
    },
  ]),
];

export default routes;
