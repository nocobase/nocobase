import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Env, Hono, MiddlewareHandler } from 'hono';
import {
  distributionOpenapi,
  domainRouter,
  requireDistributionAccess,
  DIST_ACCEPT_NPM,
  DIST_TARGET_PATTERN,
  distAccepts,
  type DistResolution,
  DistTargetParams,
  DistTargetQuery,
  resolutionEnv,
  type Agents,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

export function createRoute(
  services: Pick<Agents, 'runners' | 'dist' | 'downloadTokens'>,
  fallback?: MiddlewareHandler,
): Hono<Env> {
  return domainRouter<Env>().get(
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
}

/** GET /api/agents/dist/products/:product/targets/:target. */
const agentsResolveDistArtifact: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    (app) =>
      createRoute(
        app.container.resolve(agentsToken),
        app.container
          .resolve(authenticationToken)
          .required({ scopedKeys: true }) as MiddlewareHandler,
      ) as unknown as Hono,
  );
export default agentsResolveDistArtifact;
