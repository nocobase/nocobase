import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type AgentReach = adminRoutes.AgentReach;
const { tags, AgentReachQuery, AgentReachSchema } = adminRoutes;

/** GET /api/agents/:agentId/reach. */
const agentsGetAgentReach: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/:agentId/reach',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Preview what an agent would do for a person',
        operationId: 'agentsGetAgentReach',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'agent reach',
          args: ['agentId'],
          flags: { agentId: { name: 'agent' }, userId: { name: 'user' } },
        }),
        description:
          'The business actions the agent would hold were the person to wake it: of those the agent has, the ones the person holds. Needs `agents.agents` read.',
        responses: {
          200: dataResponse(AgentReachSchema),
          404: noAgent,
          ...apiErrorResponses,
        },
      }),
      agentParam,
      apiValidator('query', AgentReachQuery),
      async (context) => {
        const agent = await services.agents.get(
          context.req.valid('param').agentId,
        );
        const { userId } = context.req.valid('query');
        const held = await services.gate.allowed({
          kind: 'run',
          userId,
          displayName: agent.name,
          agent,
        });
        const offered = new Set(services.actions.keys());
        const data: AgentReach = {
          userId,
          actions: [...held].filter((key) => offered.has(key)),
        };
        return context.json({ data });
      },
    );
  });

export default agentsGetAgentReach;
