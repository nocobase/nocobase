import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';

import routes from '../../server/routes/index.js';

/** Mounts the same API key contributions as an application. */
export async function mountApiKeyRoutes(
  app: AppPluginApplication,
): Promise<Hono> {
  const router = new Hono();
  for (const route of routes) router.route('/', await route.createRouter(app));
  return router;
}
