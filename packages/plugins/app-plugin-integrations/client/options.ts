import type { IntegrationFormDefinition } from './registry.js';

export interface IntegrationsClientOptions {
  /** Integration forms the application registers itself, beside those integration plugins register through the token. */
  readonly forms?: readonly IntegrationFormDefinition[];
  /**
   * `false` leaves out the Integrations category and the page's route, for an application that routes `IntegrationsPage`
   * itself, such as inside a settings module of its own, with `IntegrationConnectPage` at `connect/:integration` and
   * `ConnectionDetailPage` at `:connectionId` below it. It keeps the route name `integrationsSettings`, so stored page
   * grants still apply, and the page's `authz`.
   */
  readonly routes?: false;
}
