import { managementRoute } from '@nocobase/app-plugin-department/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
const route: AppApiRouteContribution<AppPluginApplication> = managementRoute(
  'DeleteJobTitle',
  'delete',
  '/job-titles/:jobTitleId',
  'Delete job title',
);
export default route;
