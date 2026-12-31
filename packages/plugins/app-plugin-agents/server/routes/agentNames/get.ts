import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, AgentNameSchema, caller } = adminRoutes;

/** GET /api/settings/agents/agentNames. */
const agentsListAgentNames: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { usageOfAll } = adminRoutes.adminRequestHelpers(services, container);
    return new Hono().onError(errorHandler).get(
      '/settings/agents/agentNames',
      agentsGuards(container).settings('agents.prices', 'read'),
      describeRoute({
        tags,
        summary: 'List the names of agents',
        operationId: 'agentsListAgentNames',
        // UI-only: the names runs show.
        ...cliRoute(false),
        description:
          'Every agent there has been, removed ones and the application’s own included, by id and name: what the runs that name them show. Chat turns an application’s assistant had with a model service’s model directly are named by that service and model (`hasPage` false), only from the runs the caller’s usage report counts: requires agents.prices read for usage names.',
        responses: {
          200: listResponse(AgentNameSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const who = caller(context);
        const agents = await services.agents.directory(services.tx.read());
        const data = [
          ...agents,
          // Named from usage, so offered only as the caller's usage report counts it.
          ...(await services.reporting.unrecordedChatAgents(
            { userId: who.userId, allRuns: await usageOfAll(who) },
            new Set(agents.map((agent) => agent.id)),
          )),
        ];
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListAgentNames;
