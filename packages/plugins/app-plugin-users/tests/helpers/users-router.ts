import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { Hono } from 'hono';

import usersPlugin from '../../server/plugin.js';

/**
 * Every route the plugin contributes, mounted below one router in the plugin's order, as the application mounts them
 * below `/api`. `contributions` replaces the plugin's list, as a test standing in for an application's overrides does.
 */
export async function createUsersRouter(
  app: AppPluginApplication,
  contributions: readonly AppRouteContribution<AppPluginApplication>[] = usersPlugin.routes,
): Promise<Hono> {
  const router = new Hono();
  for (const contribution of contributions)
    router.route('/', await contribution.createRouter(app));
  return router;
}
