import type { AppProductEdition } from '@nocobase/app-client';
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { createFoundationRoutes } from './routes.js';

export interface FoundationClientPluginOptions {
  /**
   * The NocoBase product edition this application runs as. When omitted, it is read from `public.app.edition`
   * published by the server from `package.json`. Only Community (`ce`) registers System settings › Edition and
   * support.
   */
  readonly edition?: AppProductEdition;
}

/**
 * The plugins page under System settings › System, redirects from the earlier App Foundation pages, and — in
 * Community applications — Edition and support. An application replaces a page with an entry in its
 * `routeComponentOverrides` list, such as `@nocobase/app-plugin-foundation:plugins` or
 * `@nocobase/app-plugin-foundation:edition`.
 */
const foundation: AppClientPluginFactory<FoundationClientPluginOptions> =
  defineClientPlugin<FoundationClientPluginOptions>({
    packageName: '@nocobase/app-plugin-foundation',
    locales,
    routes: (options) => [createFoundationRoutes(options)],
  });

export default foundation;
