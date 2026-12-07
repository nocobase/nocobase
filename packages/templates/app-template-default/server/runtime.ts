import defaultConfigs from './config/index.js';
import {
  defineAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';

import { createAppConfig } from './config.js';
import apiRouteOverrides from './overrides/index.js';
import plugins from './plugins.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';
import locales from './locales/index.js';

const appRuntime: AppRuntimeDefinition = defineAppRuntime({
  deploymentRootDir: import.meta.filename.endsWith('.ts') ? '.' : '..',
  createAppConfig,
  defaultConfigs,
  plugins,
  serviceProviders,
  routes,
  // Plugin API routes this application took over with `nocobase plugin eject`; the module is generated.
  apiRouteOverrides,
  // The application's own server locale files, which are what decides the languages the server offers.
  locales,
});

export default appRuntime;
