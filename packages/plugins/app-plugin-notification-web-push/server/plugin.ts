import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import serviceProviders from './providers/index.js';
import locales from './locales/index.js';
import routes from './routes/index.js';
import { createWorkerRoutes, type PushWorkerOptions } from './worker.js';

export function defineWebPushPlugin(
  worker: PushWorkerOptions = {},
): AppServerPlugin {
  return defineServerPlugin({
    baseDir: path.resolve(import.meta.dirname, '..'),
    packageName: '@nocobase/app-plugin-notification-web-push',
    serviceProviders,
    locales,
    routes: [...routes, createWorkerRoutes(worker)],
    database: {
      migrations: './database/migrations',
    },
  });
}

const plugin: AppServerPlugin = defineWebPushPlugin();
export default plugin;
