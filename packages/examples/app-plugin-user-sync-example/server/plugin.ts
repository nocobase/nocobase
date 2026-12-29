import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import demoHr from './demo-hr.js';
import locales from './locales/index.js';
import { HrSyncProvider } from './provider.js';

const userSyncExamplePlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-user-sync-example',
  serviceProviders: [HrSyncProvider],
  locales,
  routes: [demoHr],
});

export default userSyncExamplePlugin;
