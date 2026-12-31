import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

import {
  agentsGuards,
  cliAccessRoutes,
  errorHandler,
  personOrRunSecurity,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { cliAccessServiceToken } from '@nocobase/app-plugin-agents/server/tokens';

const { CliSettingsSchema, cliSettingsView, tags } = cliAccessRoutes;

/** GET /api/agents/cli/settings. */
const agentsGetCliSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const cliAccess = container.resolve(cliAccessServiceToken);
    const config = app.config as cliAccessRoutes.CliConfigAccess;

    return new Hono().onError(errorHandler).get(
      '/agents/cli/settings',
      agentsGuards(container).settings('agents.cliAccess', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get the CLI access settings',
        operationId: 'agentsGetCliSettings',
        ...cliRoute({
          action: 'agents.cliAccess/read',
          command: 'cli settings get',
        }),
        description:
          'Whether external CLI access is on and read-only, its active command name and display name, which modules and commands it exposes, and the configuration store `revision` to send back with a change. Needs `agents.cliAccess` read.',
        responses: {
          200: dataResponse(CliSettingsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await cliSettingsView(
            cliAccess,
            config,
            app.publicBasePath,
            await context.get('caller').can('agents.cliAccess', 'manage'),
          ),
        }),
    );
  });

export default agentsGetCliSettings;
