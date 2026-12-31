import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import storageRoutes from './routes/index.js';

export interface FileServerPluginOptions {
  /** Register the storage overview and disk check endpoints. Defaults to true. */
  storageManagementRoutes?: boolean;
}

export function createFileServerPlugin(
  options: FileServerPluginOptions = {},
): AppServerPlugin {
  return defineServerPlugin({
    locales: () => import('./locales/index.js'),
    baseDir: path.resolve(import.meta.dirname, '..'),
    packageName: '@nocobase/app-plugin-file',
    serviceProviders,
    routes: options.storageManagementRoutes === false ? [] : storageRoutes,
  });
}

const plugin: AppServerPlugin = createFileServerPlugin();
export default plugin;
