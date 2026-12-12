import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
import { Cable } from 'lucide-react';

import { INTEGRATIONS_SETTINGS } from './constants.js';
import type { IntegrationsClientOptions } from './options.js';

/** Where the page is mounted, below the System settings path. */
export const INTEGRATIONS_PATH = '/integrations';

/**
 * The pages that cover the integrations page: a new connection of one integration, and an integration's own page,
 * by the id its card has (its family's for a family). An application that routes `IntegrationsPage` itself
 * (`routes: false`) declares the same two children with the exported `IntegrationConnectPage` and
 * `IntegrationDetailPage`, at these paths, so the cards' links resolve.
 */
const integrationsChildRoutes: readonly AppClientRouteDefinition[] = [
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
      import('./pages/integration-page.js').then((module) => ({
        default: module.IntegrationConnectPage,
      })),
  },
  {
    name: 'integrationsSettingsDetail',
    path: ':integration',
    breadcrumb: { title: 'navigation.integrationDetail' },
    presentation: { kind: 'child-page' },
    componentLoader: () =>
      import('./pages/integration-page.js').then((module) => ({
        default: module.IntegrationDetailPage,
      })),
  },
];

/**
 * System settings › System › Integrations at `/settings/integrations`, in the System category the application
 * declares. An application renames, reorders or hides it with `defineSettingsCategories()`, or leaves it out with
 * `routes: false` and routes `IntegrationsPage` itself. The page checks the `integrations` settings item's `read`, as
 * its endpoints do.
 */
export default function routes(
  options: IntegrationsClientOptions | undefined,
): readonly AppClientRouteContribution[] {
  if (options?.routes === false) return [];
  return [
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.system,
        name: 'integrationsSettings',
        path: INTEGRATIONS_PATH,
        auth: 'required',
        authz: {
          resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
          action: 'read',
        },
        navigation: {
          title: 'navigation.integrations',
          description: 'navigation.integrationsDescription',
          icon: Cable,
        },
        breadcrumb: { title: 'navigation.integrations' },
        componentLoader: () => import('./pages/integrations-page.js'),
        children: integrationsChildRoutes,
      },
    ]),
  ];
}
