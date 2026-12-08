import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  installOpenapi,
  installScript,
  requestedServer,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

/** GET /api/agents/dist/installScript. */
const agentsGetRunnerInstallScript: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config, publicBasePath }) =>
    new Hono().get(
      '/agents/dist/installScript',
      describeRoute(installOpenapi),
      (context) =>
        context.body(
          installScript({
            cli: container.resolve(agentsToken).cli.name,
            server: requestedServer(context, {
              publicBasePath,
              publicOrigin: () =>
                config.get?.<{ publicOrigin?: string }>('app')?.publicOrigin,
            }),
          }),
          200,
          {
            'content-type': 'text/x-shellscript; charset=utf-8',
            'cache-control': 'no-cache',
          },
        ),
    ),
  );

export default agentsGetRunnerInstallScript;
