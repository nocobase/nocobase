import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { appearanceRoutes } from './routes.js';

const config: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config',
  locales,
  routes: [appearanceRoutes],
});

export default config;
