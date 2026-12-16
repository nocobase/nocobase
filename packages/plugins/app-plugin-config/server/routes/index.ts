import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import appearanceRoutes from './appearance.js';
import configRoutes from './config.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  configRoutes,
  appearanceRoutes,
];
export default routes;
