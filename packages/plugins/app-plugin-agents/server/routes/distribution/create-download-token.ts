import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';
import {
  requireRunnerAdmin,
  distributionOpenapi,
  domainRouter,
  type Agents,
  runnerAdminRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

export function createRoute(
  services: Pick<Agents, 'downloadTokens'>,
  person: MiddlewareHandler<runnerAdminRoutes.AdminEnv>,
): Hono<runnerAdminRoutes.AdminEnv> {
  return domainRouter<runnerAdminRoutes.AdminEnv>().post(
    '/agents/dist/downloadTokens',
    person,
    describeRoute(distributionOpenapi.mint),
    async (context) =>
      context.json(
        {
          data: await services.downloadTokens.create(
            context.get('caller').userId,
          ),
        },
        201,
      ),
  );
}

/** POST /api/agents/dist/downloadTokens. */
const agentsCreateDistDownloadToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    (app) =>
      createRoute(
        app.container.resolve(agentsToken),
        requireRunnerAdmin(app.container),
      ) as unknown as Hono,
  );
export default agentsCreateDistDownloadToken;
