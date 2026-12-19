import { ServiceProvider } from '@nocobase/service-provider';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import path from 'node:path';

import {
  type AppPluginApplication,
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import routes from './routes/index.js';
import { DATABASE_EXPLORER_PAGE } from './route-kit.js';

class ExplorerAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = '@nocobase/app-plugin-database-explorer/authorization';
  public override async boot(): Promise<void> {
    const { container } = this.app;
    if (!container.has(authorizationToken)) return;
    container.resolve(authorizationToken).resources.define({
      id: 'databaseExplorer',
      surface: 'settings',
      title: {
        key: 'authorization.title',
        ns: '@nocobase/app-plugin-database-explorer',
      },
      usedOn: [DATABASE_EXPLORER_PAGE],
      actions: {
        read: {
          title: {
            key: 'options.actions.read',
            ns: '@nocobase/app-plugin-authorization',
          },
        },
      },
    });
  }
}

/**
 * No Server locales. Failures answer with a stable `code` and a fixed English
 * message, and the Client renders the wording for that code in the viewer's
 * language. Declaring Server locale resources that nothing consults would read
 * as translated API errors without producing any.
 */
const databaseExplorerPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-database-explorer',
  serviceProviders: [ExplorerAuthorizationProvider],
  routes,
});

export default databaseExplorerPlugin;
