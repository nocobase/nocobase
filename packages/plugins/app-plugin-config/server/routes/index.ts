import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import configRoutes from './config.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  configRoutes,
];
export default routes;
