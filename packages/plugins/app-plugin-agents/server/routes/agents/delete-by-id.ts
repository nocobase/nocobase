import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, caller } = adminRoutes;

/** DELETE /api/agents/:agentId. */
const agentsDeleteAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).delete(
      '/agents/:agentId',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Remove a Chat Agent',
        operationId: 'agentsDeleteAgent',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'agent remove',
          args: ['agentId'],
          flags: { agentId: { name: 'agent' } },
        }),
        description:
          'Removes a Chat Agent: people can no longer pick it, and its conversations stay readable. A Coding Agent is disabled instead (`AGENT_MANAGED`). Needs `agents.agents` manage.',
        responses: {
          204: emptyResponse('Removed.'),
          400: apiErrorResponse(
            400,
            'Not a Chat Agent (`AGENT_MANAGED`), or it is the team default (`AGENT_TEAM_DEFAULT`).',
          ),
          404: noAgent,
          ...apiErrorResponses,
        },
      }),
      agentParam,
      async (context) => {
        await services.agents.remove(
          context.req.valid('param').agentId,
          caller(context).userId,
        );
        return context.body(null, 204);
      },
    );
  });

export default agentsDeleteAgent;
