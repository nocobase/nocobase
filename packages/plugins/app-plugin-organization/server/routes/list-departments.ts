import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  listDepartmentsRoute,
} from '@nocobase/app-plugin-organization/server/route-kit';

export { listDepartmentsRoute };

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listDepartmentsRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
