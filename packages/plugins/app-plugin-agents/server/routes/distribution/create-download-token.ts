import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  errorHandler,
  requireRunnerAdmin,
  distributionOpenapi,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

/** POST /api/agents/dist/downloadTokens. */
const agentsCreateDistDownloadToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    return new Hono()
      .onError(errorHandler)
      .post(
        '/agents/dist/downloadTokens',
        requireRunnerAdmin(app.container, 'own'),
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
  });

export default agentsCreateDistDownloadToken;
