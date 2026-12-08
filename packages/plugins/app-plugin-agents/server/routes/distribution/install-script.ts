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
  type InstallRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

export function createRoute(options: InstallRoutesOptions): Hono {
  return new Hono().get(
    '/agents/dist/installScript',

    describeRoute(installOpenapi),
    (context) =>
      context.body(
        installScript({
          cli: options.cli(),
          server: requestedServer(context, options),
          ...(options.distBase === undefined
            ? {}
            : { distBase: options.distBase }),
        }),
        200,
        {
          'content-type': 'text/x-shellscript; charset=utf-8',
          'cache-control': 'no-cache',
        },
      ),
  );
}

/** GET /api/agents/dist/installScript. */
const agentsGetRunnerInstallScript: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    (app) =>
      createRoute({
        cli: () => app.container.resolve(agentsToken).cli.name,
        publicBasePath: app.publicBasePath,
        publicOrigin: () =>
          app.config.get?.<{ publicOrigin?: string }>('app')?.publicOrigin,
      }) as unknown as Hono,
  );
export default agentsGetRunnerInstallScript;
