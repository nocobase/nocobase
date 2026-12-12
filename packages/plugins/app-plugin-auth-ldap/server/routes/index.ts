import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import testConnection from './connection/test-connection.js';
import getSettings from './settings/get-settings.js';

/**
 * The administrator's view of LDAP sign-in, one endpoint per file: the effective settings, behind the Authentication
 * settings `read` permission, and the connection test, behind its own permission. The sign-in endpoint is the
 * `ldap()` Better Auth plugin, served by the authentication plugin's gateway.
 */
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  getSettings,
  testConnection,
];

export default routes;
