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
const {
  visibilityFilter,
  tags,
  PageTokenMetaSchema,
  RunSchema,
  RunListQuery,
  caller,
} = adminRoutes;

/** GET /api/me/agents/runs. */
const agentsPersonalListRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runFilter, runPage } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/me/agents/runs',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: List runs',
        operationId: 'agentsPersonalListRuns',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: listResponse(RunSchema.clone(), PageTokenMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RunListQuery.clone()),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');

        const runs = await services.runs.list({
          ...runFilter(query),
          visibility: await visibilityFilter(
            services.tx.read(),
            services.subjects,
            who.userId,
            false,
          ),
        });
        return context.json(await runPage(context, runs, query.pageSize));
      },
    );
  });

export default agentsPersonalListRuns;
