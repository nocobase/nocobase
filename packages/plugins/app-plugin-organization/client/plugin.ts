import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import { ORGANIZATION_NAMESPACE } from '../shared/access.js';
import locales from './locales/index.js';
import { organizationRoutes, type OrganizationRouteOptions } from './routes.js';
import serviceProviders from './service-provider.js';

export interface OrganizationClientOptions {
  /**
   * Where the Departments and Members pages open (`OrganizationRouteOptions`). Omitted, they stay in System settings ›
   * Organization only.
   */
  readonly routes?: OrganizationRouteOptions;
}

/**
 * Registers the plugin's locales and its two pages, Departments and Members (`client/routes.ts`): in the Organization
 * category of System settings by default, and in the application's business menu when `routes.menu` says where. An
 * application or another plugin replaces either page with `routeComponentOverrides` and the ids in
 * `ORGANIZATION_ROUTES` and `ORGANIZATION_MENU_ROUTES`.
 */
const organization: AppClientPluginFactory<OrganizationClientOptions> =
  defineClientPlugin<OrganizationClientOptions>({
    packageName: ORGANIZATION_NAMESPACE,
    locales,
    serviceProviders,
    routes: (options) => organizationRoutes(options?.routes),
  });

export default organization;
