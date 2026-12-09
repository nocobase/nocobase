import {
  defineSystemSettingsRoutes,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
import { Cable } from 'lucide-react';

import { CONNECTIONS_SETTINGS } from './constants.js';
import type { ConnectionsClientOptions } from './options.js';

/**
 * The pages that cover the connections page: a connection's own page, and a platform's connect page. An application that
 * routes `ConnectionsPage` itself (`routes: false`) declares the same two children with the exported
 * `ConnectionDetailPage` and `ConnectionConnectPage`, at these paths, so the cards' links resolve.
 */
const connectionsChildRoutes: readonly AppClientRouteDefinition[] = [
  {
    // Fixed segments before the connection's id.
    name: 'connectionsSettingsConnect',
    path: 'connect/:platform',
    authz: {
      resource: { type: 'settings', id: CONNECTIONS_SETTINGS },
      action: 'manage',
    },
    breadcrumb: { title: 'navigation.connectPlatform' },
    presentation: { kind: 'child-page' },
    componentLoader: () =>
      import('./pages/connections.js').then((module) => ({
        default: module.ConnectionConnectPage,
      })),
  },
  {
    name: 'connectionsSettingsDetail',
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
 * System settings › Integrations › Connections at `/settings/connections`. Integrations is a category of this
 * plugin's own, which platform plugins join with `parent: 'integrations'`; an application renames, reorders or hides it
 * with `defineSettingsCategories()`, or leaves both out with `routes: false` and routes `ConnectionsPage` itself. The page checks the `connections` settings item's `read`, as its endpoints do.
 */
export default function routes(
  options: ConnectionsClientOptions | undefined,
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
        name: 'connectionsSettings',
        path: '/connections',
        auth: 'required',
        authz: {
          resource: { type: 'settings', id: CONNECTIONS_SETTINGS },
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
