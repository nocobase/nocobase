import locales from '../shared/directory-locales/index.js';
import routes from './routes/index.js';
import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import serviceProviders from './providers/index.js';

const departmentPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-department',
  serviceProviders,
  locales,
  routes,
  database: { migrations: './database/migrations' },
});

export default departmentPlugin;
