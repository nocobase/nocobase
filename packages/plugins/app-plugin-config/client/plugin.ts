import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { configRoutes } from './routes.js';

/**
 * Registers the plugin's translations and System settings › Application configuration (`client/routes.ts`), at
 * `/settings/config`. An application replaces the page with `routeComponentOverrides`.
 */
const config: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config',
  locales,
  routes: [configRoutes],
});

export default config;
