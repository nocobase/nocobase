import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
const { visibilityFilter, tags, AgentNameSchema, RunAgentsQuery, caller } =
  adminRoutes;

/** GET /api/me/agents/runAgents. */
const agentsPersonalListRunAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runAgents',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: "Personal: List the agents of a subject's runs",
        operationId: 'agentsPersonalListRunAgents',
        // UI-only: the options of a run history's agent filter.
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: listResponse(AgentNameSchema.clone()),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RunAgentsQuery.clone()),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');
        // The same runs `GET /runs` shows: a private subject's only to the people involved.
        const ids = await services.runs.agentIds({
          subjectKind: query.subjectKind,
          subjectId: query.subjectId,
          visibility: await visibilityFilter(
            services.tx.read(),
            services.subjects,
            who.userId,
            false,
          ),
        });
        const data = await services.agents.directory(services.tx.read(), ids);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsPersonalListRunAgents;
