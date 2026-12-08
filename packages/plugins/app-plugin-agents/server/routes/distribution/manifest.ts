import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { Env, Hono, MiddlewareHandler } from 'hono';
import {
  distributionOpenapi,
  domainRouter,
  requireDistributionAccess,
  type Agents,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

export function createRoute(
  services: Pick<Agents, 'runners' | 'dist' | 'downloadTokens'>,
  fallback?: MiddlewareHandler,
): Hono<Env> {
  return domainRouter<Env>().get(
    '/agents/dist/manifest',
    requireDistributionAccess(services, fallback),
    describeRoute(distributionOpenapi.manifest),
    async (context) => context.json({ data: await services.dist.manifest() }),
  );
}

/** GET /api/agents/dist/manifest. */
const agentsGetDistManifest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    (app) =>
      createRoute(
        app.container.resolve(agentsToken),
        app.container
          .resolve(authenticationToken)
          .required({ scopedKeys: true }) as MiddlewareHandler,
      ) as unknown as Hono,
  );
export default agentsGetDistManifest;
