import { managementRoute } from '@nocobase/app-plugin-department/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
const route: AppApiRouteContribution<AppPluginApplication> = managementRoute(
  'ListMembers',
  'get',
  '/members',
  'List members',
);
export default route;
