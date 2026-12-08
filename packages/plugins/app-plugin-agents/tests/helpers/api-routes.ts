import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import routes from '../../server/routes/index.js';

/** Mount the same endpoint contributions as the plugin, under the router's API prefix. */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(async (app) => {
    const router = new Hono();
    for (const contribution of routes)
      router.route('/', await contribution.createRouter(app));
    return router;
  });
