import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import type { ConnectionsClientOptions } from './options.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const connections: AppClientPluginFactory<
  ConnectionsClientOptions | undefined
> = defineClientPlugin<ConnectionsClientOptions | undefined>({
  packageName: '@nocobase/app-plugin-connections',
  locales,
  routes,
  serviceProviders,
});

export default connections;
