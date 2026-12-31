import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';

import routes from '../../server/routes/index.js';

/** Every route of the plugin on one router, in the order the application mounts them. */
export async function createPluginRouter(
  app: AppPluginApplication,
): Promise<Hono> {
  const router = new Hono();
  for (const contribution of routes) {
    router.route('/', await contribution.createRouter(app));
  }
  return router;
}
