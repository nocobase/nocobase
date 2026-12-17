import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { Hono } from 'hono';
import {
  apiNotFoundHandler,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

import { errorHandler } from '../kernel/http.js';
import { agentsGuards } from '../route-support/guards.js';
import {
  apiKeyOnly,
  mcpCallOf,
  mcpEnabled,
  mcpMethodNotAllowed,
  mcpUse,
} from '../route-support/mcp.js';
import { mcpServiceToken } from './index.js';

/**
 * `/api/mcp`, beside the documented routes rather than among them (`server/routes/`): it is a transport for other
 * routes, not an endpoint an application ejects.
 *: the MCP Server (Streamable HTTP, stateless, JSON responses). While it is disabled it answers `404` like a
 * path that does not exist; without an API key `401` (a browser session is not one); to an issued credential or a
 * caller without `agents.mcp` use `403`. Every action it invokes is a request of its own with the caller's credential.
 */
const mcpEndpoint: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const mcp = container.resolve(mcpServiceToken);
    const enabled = mcpEnabled(mcp);

    return new Hono()
      .onError(errorHandler)
      .post(
        '/mcp',
        enabled,
        apiKeyOnly,
        agentsGuards(container).personOrScopedKey,
        mcpUse,
        // A JSON-RPC transport (MCP Streamable HTTP), not a request and response of the API; each action it invokes is
        // an ordinary documented route.
        describeRoute({ hide: true }),
        // The actions it invokes are audited as themselves.
        describeAudit(false),
        async (context) => {
          const call = await mcpCallOf(
            mcp,
            context,
            container.has(authenticationToken)
              ? container.resolve(authenticationToken)
              : undefined,
          );
          if (!call) return apiNotFoundHandler(context);
          return mcp.handle(context.req.raw, call);
        },
      )
      .on(
        ['GET', 'DELETE'],
        '/mcp',
        enabled,
        // The MCP transport's stream and session endpoints, which a stateless server does not offer.
        describeRoute({
          hide: true,
          'x-agent-read-opt-out':
            'The MCP transport opens no stream here; agents call the documented routes directly.',
        }),
        mcpMethodNotAllowed,
      );
  });

export default mcpEndpoint;
