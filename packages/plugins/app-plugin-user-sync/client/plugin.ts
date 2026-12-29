import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { USER_SYNC_NAMESPACE } from './namespace.js';
import serviceProviders from './providers/index.js';
import { userSyncRoutes } from './routes.js';

/** System settings › User sync, and the registry sync source plugins add their connection forms to. */
const userSync: AppClientPluginFactory = defineClientPlugin({
  packageName: USER_SYNC_NAMESPACE,
  locales,
  serviceProviders,
  routes: [userSyncRoutes],
});

export default userSync;
