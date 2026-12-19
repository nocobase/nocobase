import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import routes from './routes.js';

/**
 * Registers the LDAP settings page and the plugin's translations. The sign-in page belongs to the application: it
 * offers the method with `useLdapSignInMethod()` and `useLdapLogin()`.
 */
const authLdap: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-auth-ldap',
  locales,
  routes,
});

export default authLdap;
