import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { mailApiRoutes as routes } from '../../server/routes/index.js';

export const mailApiRoutes = defineApiRoutes<AppPluginApplication>(
  async (app) => {
    const router = new Hono();
    for (const route of routes)
      router.route('/', await route.createRouter(app));
    return router;
  },
);
