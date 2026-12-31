import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  cliAccessRoutes,
  errorHandler,
  requireCliUse,
  distributionOpenapi,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  cliAccessServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';

/** POST /api/agents/dist/downloadTokens. */
const agentsCreateDistDownloadToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const cliAccess = app.container.has(cliAccessServiceToken)
      ? app.container.resolve(cliAccessServiceToken)
      : undefined;
    return new Hono()
      .onError(errorHandler)
      .post(
        '/agents/dist/downloadTokens',
        requireCliUse(app.container),
        describeRoute(distributionOpenapi.mint),
        async (context) => {
          if (cliAccess) cliAccessRoutes.assertCliAccessEnabled(cliAccess);
          return context.json(
            {
              data: await services.downloadTokens.create(
                context.get('caller').userId,
              ),
            },
            201,
          );
        },
      );
  });

export default agentsCreateDistDownloadToken;
