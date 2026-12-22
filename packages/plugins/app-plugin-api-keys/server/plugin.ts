import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import { defineAuthenticatorVariant } from '@nocobase/app-plugin-authentication/server';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const apiKeysPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-api-keys',
  configVariants: [defineAuthenticatorVariant({ type: 'api-key' })],
  serviceProviders,
  locales,
  routes,
  database: {
    migrations: './database/migrations',
  },
});

export default apiKeysPlugin;
