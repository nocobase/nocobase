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
import {
  agentsToken,
  cliAccessServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';

/** GET /api/agents/dist/installScript. */
const agentsGetRunnerInstallScript: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config, publicBasePath }) =>
    new Hono().get(
      '/agents/dist/installScript',
      describeRoute(installOpenapi),
      (context) => {
        const services = container.resolve(agentsToken);
        const cliAccess = container.has(cliAccessServiceToken)
          ? container.resolve(cliAccessServiceToken)
          : undefined;
        const brand = cliAccess?.brand();
        const cliEnabled = cliAccess ? cliAccess.settings().enabled : true;
        return context.body(
          installScript({
            cli: brand?.bin ?? services.cli.name,
            product: brand?.product ?? services.cli.name,
            ...(brand?.displayName ? { displayName: brand.displayName } : {}),
            ...(brand?.envPrefix ? { envPrefix: brand.envPrefix } : {}),
            cliEnabled,
            server: requestedServer(context, {
              publicBasePath,
              publicOrigin: () =>
                config.get?.<{ publicOrigin?: string }>('app')?.publicOrigin,
            }),
          }),
          200,
          {
            'content-type': 'text/x-shellscript; charset=utf-8',
            'cache-control': 'private, no-store',
          },
        );
      },
    ),
  );

export default agentsGetRunnerInstallScript;
