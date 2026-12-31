import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import routes from './routes.js';
import locales from './locales/index.js';
import serviceProviders from './service-provider.js';

/**
 * Registers the locales for the resource title the plugin's server registers with the authorization catalog, and adds
 * Restriction rules to the Data rules of the authorization plugin's Roles and permissions page.
 */
const authzRestrictionRules: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-authz-restriction-rules',
  routes,
  locales,
  serviceProviders,
});

export default authzRestrictionRules;
