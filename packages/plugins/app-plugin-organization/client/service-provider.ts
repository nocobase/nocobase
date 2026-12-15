import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { assertOrganizationPagePaths } from './routes.js';

/**
 * Refuses to start when a menu group's own path puts an organization page, this plugin's or an extension's mounted
 * with `defineOrganizationPageRoutes()`, under a prefix the server answers itself,
 * such as `/api`, where opening the page directly or refreshing it would reach the server instead of the page.
 */
export class OrganizationServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-organization/client';

  public override register(): void {
    assertOrganizationPagePaths(this.app.runtime.routes);
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  OrganizationServiceProvider,
];

export default serviceProviders;
