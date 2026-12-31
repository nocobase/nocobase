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
const { tags, RunEventItemSchema, SeqPageMetaSchema, RunEventsQuery } =
  adminRoutes;

/** GET /api/me/agents/runs/:runId/events. */
const agentsPersonalListRunEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { eventPage, runParam, noRun, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runs/:runId/events',
      agentsGuards(container).personal,
      runAccess('read'),
      describeRoute({
        tags,
        summary: "Personal: List a run's events",
        operationId: 'agentsPersonalListRunEvents',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: listResponse(RunEventItemSchema.clone(), SeqPageMetaSchema),
          404: noRun,
          ...apiErrorResponses,
        },
      }),
      runParam,
      apiValidator('query', RunEventsQuery.clone()),
      async (context) => {
        return context.json(
          await eventPage(
            context.req.valid('param').runId,
            context.req.valid('query'),
          ),
        );
      },
    );
  });

export default agentsPersonalListRunEvents;
