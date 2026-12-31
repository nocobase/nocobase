import { managementRoute } from '@nocobase/app-plugin-department/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
const route: AppApiRouteContribution<AppPluginApplication> = managementRoute(
  'ListJobTitles',
  'get',
  '/job-titles',
  'List job titles',
);
export default route;
