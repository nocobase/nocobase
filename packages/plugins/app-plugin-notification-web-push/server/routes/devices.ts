import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import routes from './index.js';

/** Compose the device endpoints for callers that mount them outside the plugin. */
export function createDeviceRoutes(): AppApiRouteContribution<AppPluginApplication> {
  return defineApiRoutes(async (app) => {
    const router = new Hono();
    for (const route of routes)
      router.route('/', await route.createRouter(app));
    return router;
  });
}
