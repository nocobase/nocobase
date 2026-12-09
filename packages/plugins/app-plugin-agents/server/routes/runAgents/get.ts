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

/** GET /api/agents/runAgents. */
const agentsListRunAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runVisibility } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/runAgents',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "List the agents of a subject's runs",
        operationId: 'agentsListRunAgents',
        // UI-only: the options of a run history's agent filter.
        ...cliRoute(false),
        description: `Every agent with at least one run on the subject, removed ones included, by id and name, each once. Counts the runs \`GET /api/agents/runs\` shows the caller: ${runVisibility}`,
        responses: {
          200: listResponse(AgentNameSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RunAgentsQuery),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');
        // The same runs `GET /runs` shows: a private subject's only to the people involved.
        const all =
          services.subjects.get(query.subjectKind)?.private !== true &&
          (await who.can('agents.agents', 'read'));
        const ids = await services.runs.agentIds({
          subjectKind: query.subjectKind,
          subjectId: query.subjectId,
          visibility: await visibilityFilter(
            services.tx.read(),
            services.subjects,
            who.userId,
            all,
          ),
        });
        const data = await services.agents.directory(services.tx.read(), ids);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListRunAgents;
