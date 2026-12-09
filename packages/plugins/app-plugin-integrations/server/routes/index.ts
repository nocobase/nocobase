import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  connectionsInternalToken,
  integrationsConfigInternalToken,
} from '../providers/integrations.js';
import { integrationsToken } from '../tokens.js';
import { createConnectionsRoutes } from './connections.js';

// Every administration route installs its own authentication and the `integrations` settings check; the webhook is
// public and verified by its integration.
export const integrationsApiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, publicBasePath }) => {
    const router = new Hono();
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
