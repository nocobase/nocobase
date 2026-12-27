import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: exampleConfig,
  },
  requiredConfigSections: ['example'],
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
