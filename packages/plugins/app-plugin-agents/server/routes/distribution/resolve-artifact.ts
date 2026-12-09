import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import {
  errorHandler,
  distributionOpenapi,
  requireDistributionAccess,
  DIST_ACCEPT_NPM,
  DIST_TARGET_PATTERN,
  distAccepts,
  type DistResolution,
  DistTargetParams,
  DistTargetQuery,
  resolutionEnv,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

/** GET /api/agents/dist/products/:product/targets/:target. */
const agentsResolveDistArtifact: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const fallback = app.container
      .resolve(authenticationToken)
      .required({ scopedKeys: true }) as MiddlewareHandler;
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/dist/products/:product/targets/:target',
        requireDistributionAccess(services, fallback),
        describeRoute(distributionOpenapi.resolve),
        apiValidator('param', DistTargetParams),
        apiValidator('query', DistTargetQuery),
        async (context) => {
          const { product, target } = context.req.valid('param');
          const query = context.req.valid('query');
          const npm =
            distAccepts(query.accept, DIST_ACCEPT_NPM) &&
            DIST_TARGET_PATTERN.test(target)
              ? await services.dist.npmPackage(product)
              : null;
          const resolution: DistResolution =
            npm ?? (await services.dist.resolve(product, target));
          if (query.format === 'env')
            return context.text(resolutionEnv(resolution), 200, {
              'cache-control': 'no-store',
            });
          return context.json({ data: resolution }, 200, {
            'cache-control': 'no-store',
          });
        },
      );
  });

export default agentsResolveDistArtifact;
