import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import foundationListPlugins from './plugins/list.js';
export { default as apiRoutes } from './plugins/list.js';
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  foundationListPlugins,
];
export default routes;
