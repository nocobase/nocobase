import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import appearanceRoutes from './appearance.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  appearanceRoutes,
];
export default routes;
