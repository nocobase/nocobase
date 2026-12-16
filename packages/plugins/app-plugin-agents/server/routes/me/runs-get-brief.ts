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
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, RunBriefSchema, notFoundAs } = adminRoutes;

/** GET /api/me/agents/runs/:runId/brief. */
const agentsPersonalGetRunBrief: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, runAccess } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/me/agents/runs/:runId/brief',
      agentsGuards(container).personal,
      runAccess('read'),
      describeRoute({
        tags,
        summary: "Personal: Get a run's brief",
        operationId: 'agentsPersonalGetRunBrief',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: dataResponse(RunBriefSchema.clone()),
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

export default agentsPersonalGetRunBrief;
