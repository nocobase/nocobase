import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import routes from './routes/index.js';
export const i18nApiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(async (app) => {
    const router = new Hono();
    for (const route of routes)
      router.route('/', await route.createRouter(app));
    return router;
  });
export default routes;
