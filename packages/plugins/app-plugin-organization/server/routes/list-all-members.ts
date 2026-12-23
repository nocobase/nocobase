import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  listAllMembersRoute,
} from '@nocobase/app-plugin-organization/server/route-kit';

export { listAllMembersRoute };

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listAllMembersRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
