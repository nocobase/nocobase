import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import serviceProviders from './providers/index.js';
import routes from './routes/index.js';
import { organizationLocales } from './locales.js';

const organizationPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-organization',
  serviceProviders,
  routes,
  locales: organizationLocales,
  database: {
    migrations: './database/migrations',
  },
});

export default organizationPlugin;
