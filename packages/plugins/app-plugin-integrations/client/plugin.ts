import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import type { IntegrationsClientOptions } from './options.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const connections: AppClientPluginFactory<
  IntegrationsClientOptions | undefined
> = defineClientPlugin<IntegrationsClientOptions | undefined>({
  packageName: '@nocobase/app-plugin-integrations',
  locales,
  routes,
  serviceProviders,
});

export default connections;
