import {
  defineSystemSettingsRoutes,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
import { Cable } from 'lucide-react';

import { INTEGRATIONS_SETTINGS } from './constants.js';
import type { IntegrationsClientOptions } from './options.js';

/**
 * The pages that cover the connections page: a connection's own page, and a integration's connect page. An application that
 * routes `IntegrationsPage` itself (`routes: false`) declares the same two children with the exported
 * `ConnectionDetailPage` and `IntegrationConnectPage`, at these paths, so the cards' links resolve.
 */
const connectionsChildRoutes: readonly AppClientRouteDefinition[] = [
  {
    // Fixed segments before the connection's id.
    name: 'integrationsSettingsConnect',
    path: 'connect/:integration',
    authz: {
      resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
      action: 'manage',
    },
    breadcrumb: { title: 'navigation.connectIntegration' },
    presentation: { kind: 'child-page' },
    componentLoader: () =>
      import('./pages/connections.js').then((module) => ({
        default: module.IntegrationConnectPage,
      })),
  },
  {
    name: 'integrationsSettingsDetail',
    path: ':connectionId',
    breadcrumb: { title: 'navigation.connectionDetail' },
    presentation: { kind: 'child-page' },
    componentLoader: () =>
      import('./pages/connections.js').then((module) => ({
        default: module.ConnectionDetailPage,
      })),
  },
];

/**
 * System settings › Integrations › Connections at `/settings/integrations`. Integrations is a category of this
 * plugin's own, which integration plugins join with `parent: 'integrations'`; an application renames, reorders or hides it
 * with `defineSettingsCategories()`, or leaves both out with `routes: false` and routes `IntegrationsPage` itself. The page checks the `integrations` settings item's `read`, as its endpoints do.
 */
export default function routes(
  options: IntegrationsClientOptions | undefined,
): readonly AppClientRouteContribution[] {
  if (options?.routes === false) return [];
  return [
    defineSystemSettingsRoutes([
      {
        name: 'integrations',
        category: true,
        navigation: { title: 'navigation.integrations', order: 350 },
        children: [],
      },
      {
        parent: 'integrations',
        name: 'integrationsSettings',
        path: '/integrations/connections',
        auth: 'required',
        authz: {
          resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
          action: 'read',
        },
        navigation: {
          title: 'navigation.connections',
          description: 'navigation.connectionsDescription',
          icon: Cable,
        },
        breadcrumb: { title: 'navigation.connections' },
        componentLoader: () => import('./pages/connections.js'),
        children: connectionsChildRoutes,
      },
    ]),
  ];
}
