import {
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

// Use defineAppRoutes for business pages, defineSystemSettingsRoutes for administration and
// definePersonalSettingsRoutes for the signed-in user's own settings. Keep componentLoader lazy.
// Declare authz: pageAccess('orders') on a module page and actionAccess('orders', 'create')
// on its create child. A detail child inherits the parent check. Render children through <Outlet />.
// Pure navigation groups have neither componentLoader nor authz. Keep the public base path out of paths.
const routes: readonly AppClientRouteContribution[] = [];

export default routes;
