import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  errorHandler,
  distributionOpenapi,
  requireDistributionAccess,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

/** GET /api/agents/dist/manifest. */
const agentsGetDistManifest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const fallback = app.container
      .resolve(authenticationToken)
      .required({ scopedKeys: true }) as MiddlewareHandler;
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/dist/manifest',
        requireDistributionAccess(services, fallback),
        describeRoute(distributionOpenapi.manifest),
        async (context) =>
          context.json({ data: await services.dist.manifest() }),
      );
  });

export default agentsGetDistManifest;
