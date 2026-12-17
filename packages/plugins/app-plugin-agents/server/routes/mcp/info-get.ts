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
import {
  agentsToken,
  mcpServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';
const { MCP_USE_ACTION, McpInfoSchema, mcpInfoOf, tags } = mcpRoutes;

/** GET /api/agents/mcp/info. */
const agentsGetMcpInfo: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const mcp = container.resolve(mcpServiceToken);
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/agents/mcp/info',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Get how to connect to the MCP Server',
        operationId: 'agentsGetMcpInfo',
        'x-agent-read-opt-out':
          'Tells a signed-in person how to connect an MCP client; agents do not need it.',
        ...cliRoute(false),
        description:
          'Whether the MCP Server is on and read-only, its endpoint, whether the caller may use it (`agents.mcpClient/use`) and whether the caller may switch it on here. For the account menu of a signed-in person.',
        responses: {
          200: dataResponse(McpInfoSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const caller = context.get('caller');
        const storeEnabled =
          (app.config as mcpRoutes.McpConfigAccess).status().store.name !==
          'none';
        return context.json({
          data: mcpInfoOf(
            mcp,
            app.publicBasePath,
            services.cliBrand.displayName,
            (await caller.scope(MCP_USE_ACTION)) === 'all',
            storeEnabled && (await caller.can('agents.mcp', 'manage')),
          ),
        });
      },
    );
  });

export default agentsGetMcpInfo;
