import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import { configRoutes, appearanceRoutes } from './routes.js';
import serviceProviders, {
  type ConfigClientOptions,
} from './service-provider.js';

/**
 * Registers the plugin's translations, the configuration form registry (`configFormRegistryToken`), the Interface
 * and appearance settings page and the read-only Application configuration page at `/settings/config`
 * (`client/routes.ts`). An application adds or overrides
 * categories, sections and variants with `config({ categories, sections, variants })`, and replaces the page with
 * `routeComponentOverrides`.
 */
const config: AppClientPluginFactory<ConfigClientOptions> =
  defineClientPlugin<ConfigClientOptions>({
    packageName: '@nocobase/app-plugin-config',
    locales,
    serviceProviders,
    routes: [appearanceRoutes, configRoutes],
  });

export default config;
