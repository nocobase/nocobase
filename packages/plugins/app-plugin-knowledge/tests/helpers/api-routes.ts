import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { createKnowledgePlugin } from '../../server/plugin.js';

export function createApiRoutes(options: { readonly indexing?: boolean } = {}) {
  return defineApiRoutes<AppPluginApplication>(async (app) => {
    const router = new Hono();
    for (const route of createKnowledgePlugin(options).routes ?? [])
      router.route('/', await route.createRouter(app));
    return router;
  });
}

export const apiRoutes = createApiRoutes();
