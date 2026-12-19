import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { tags, RunBriefSchema, notFoundAs } = adminRoutes;

/** GET /api/settings/agents/runs/:runId/brief. */
const agentsGetRunBrief: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, runVisibility, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runs/:runId/brief',
      agentsGuards(container).settings('agents.agents', 'read'),
      runAccess('read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Get a run's brief",
        operationId: 'agentsGetRunBrief',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'run brief',
          args: ['runId'],
          flags: { runId: { name: 'run' } },
        }),
        description: `The brief the run's latest attempt was given. ${runVisibility}`,
        responses: {
          200: dataResponse(RunBriefSchema),
          404: notFoundAs('The run or its brief'),
          ...apiErrorResponses,
        },
      }),
      runParam,
      async (context) =>
        context.json({
          data: await services.runs.brief(context.req.valid('param').runId),
        }),
    );
  });

export default agentsGetRunBrief;
