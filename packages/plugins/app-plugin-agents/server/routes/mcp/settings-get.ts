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
  errorHandler,
  mcpRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { mcpServiceToken } from '@nocobase/app-plugin-agents/server/tokens';
const { McpSettingsSchema, mcpSettingsView, tags } = mcpRoutes;

/** GET /api/agents/mcp/settings. */
const agentsGetMcpSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const mcp = container.resolve(mcpServiceToken);
    const config = app.config as mcpRoutes.McpConfigAccess;

    return new Hono().onError(errorHandler).get(
      '/agents/mcp/settings',
      agentsGuards(container).settings('agents.mcp', 'read'),
      describeRoute({
        tags,
        summary: 'Get the MCP Server settings',
        operationId: 'agentsGetMcpSettings',
        'x-agent-read-opt-out':
          'What the MCP Server exposes is an administrator setting; agents do not read it.',
        ...cliRoute({ action: 'agents.mcp/read', command: 'mcp settings get' }),
        description:
          'Whether the MCP Server is on and read-only, which modules it exposes, and every module and action it could offer with whether each only reads, and the store `revision` to send back with a change. Needs `agents.mcp` read.',
        responses: {
          200: dataResponse(McpSettingsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await mcpSettingsView(
            mcp,
            config,
            app.publicBasePath,
            await context.get('caller').can('agents.mcp', 'manage'),
          ),
        }),
    );
  });

export default agentsGetMcpSettings;
