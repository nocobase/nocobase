import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import routes from './routes.js';
import serviceProviders from './service-provider.js';

/**
 * Registers the authenticator type `ldap`, the page of the `ldap` configuration section and the plugin's translations.
 * A sign-in page that lists the authenticators shows a form for each LDAP one by itself; one that signs in with the
 * `ldap` section does so with `useLdapSignInMethod()` and `useLdapLogin()`.
 */
const authLdap: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-auth-ldap',
  locales,
  routes,
  serviceProviders,
});

export default authLdap;
