import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import { userSyncConfig } from './config.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const userSyncPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-user-sync',
  config: { userSync: userSyncConfig },
  locales,
  serviceProviders,
  routes,
  database: { migrations: './database/migrations' },
});

export default userSyncPlugin;
