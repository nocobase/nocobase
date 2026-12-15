import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { configRoutes } from './routes.js';
import serviceProviders, {
  type ConfigClientOptions,
} from './service-provider.js';

/**
 * Registers the plugin's translations, the configuration form registry (`configFormRegistryToken`) and the read-only
 * Application configuration page (`client/routes.ts`) at `/settings/config`. An application adds or overrides
 * categories, sections and variants with `config({ categories, sections, variants })`, and replaces the page with
 * `routeComponentOverrides`.
 */
const config: AppClientPluginFactory<ConfigClientOptions> =
  defineClientPlugin<ConfigClientOptions>({
    packageName: '@nocobase/app-plugin-config',
    locales,
    serviceProviders,
    routes: [configRoutes],
  });

export default config;
