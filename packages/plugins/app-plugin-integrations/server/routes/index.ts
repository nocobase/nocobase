import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { connectionsInternalToken } from '../providers/connections.js';
import { connectionPlatformsToken } from '../tokens.js';
import { createConnectionsRoutes } from './connections.js';

// Every administration route installs its own authentication and the `connections` settings check; the webhook is
// public and verified by its platform.
export const connectionsApiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, publicBasePath }) => {
    const router = new Hono();
    router.route(
      '/',
      createConnectionsRoutes({
        authenticate: container.resolve(authenticationToken).required(),
        authorization: container.resolve(authorizationToken).middleware(),
        service: container.resolve(connectionsInternalToken),
        platforms: container.resolve(connectionPlatformsToken),
        publicBasePath: () => publicBasePath,
      }),
    );
    return router;
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  connectionsApiRoutes,
];

export default routes;
