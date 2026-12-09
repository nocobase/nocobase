import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import {
  applicationRoot,
  FoundationPluginCatalog,
} from '@nocobase/app-plugin-foundation/server/route-kit';
import { Hono } from 'hono';

import {
  connectionsInternalToken,
  integrationsConfigInternalToken,
} from '../providers/integrations.js';
import { IntegrationCatalog } from '../services/catalog.js';
import { integrationsToken } from '../tokens.js';
import { createCatalogRoutes } from './catalog.js';
import { createConnectionsRoutes } from './connections.js';

// Every administration route installs its own authentication and the `integrations` settings check; the webhook is
// public and verified by its integration.
export const integrationsApiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container, publicBasePath } = app;
    const router = new Hono();
    // Fixed segments before the routes that take an id.
    router.route(
      '/',
      createCatalogRoutes({
        authenticate: container.resolve(authenticationToken).required(),
        authorization: container.resolve(authorizationToken).middleware(),
        catalog: new IntegrationCatalog({
          rootDir: applicationRoot(app),
          plugins: new FoundationPluginCatalog({
            rootDir: applicationRoot(app),
            serverPlugins: () => app.registeredServerPlugins,
          }),
        }),
        publicOrigin: () =>
          app.config.get<{ publicOrigin?: string }>('app')?.publicOrigin ||
          null,
        publicBasePath: () => publicBasePath,
      }),
    );
    router.route(
      '/',
      createConnectionsRoutes({
        authenticate: container.resolve(authenticationToken).required(),
        authorization: container.resolve(authorizationToken).middleware(),
        service: container.resolve(connectionsInternalToken),
        integrations: container.resolve(integrationsToken),
        config: container.resolve(integrationsConfigInternalToken),
        publicBasePath: () => publicBasePath,
      }),
    );
    return router;
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  integrationsApiRoutes,
];

export default routes;
