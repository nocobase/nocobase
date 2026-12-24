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
  personOrRunSecurity,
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

/** GET /api/settings/agents/runs. */
const agentsListRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runVisibility, runFilter, runPage } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runs',
      agentsGuards(container).settings('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List runs',
        operationId: 'agentsListRuns',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'run list',
          flags: {
            subjectId: { name: 'subject' },
            agentId: { name: 'agent' },
            pageSize: { name: 'limit' },
          },
          columns: [
            'id',
            'agentId',
            'subject.kind',
            'subject.id',
            'status',
            'createdAt',
          ],
          examples: ['run list --status failed', 'run list --agent <agent>'],
        }),
        description: `Newest first, a page at a time. ${runVisibility}`,
        responses: {
          200: listResponse(RunSchema, PageTokenMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RunListQuery),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');

        const runs = await services.runs.list({
          ...runFilter(query),
          visibility: await visibilityFilter(
            services.tx.read(),
            services.subjects,
            who.userId,
            true,
          ),
        });
        return context.json(await runPage(context, runs, query.pageSize));
      },
    );
  });

export default agentsListRuns;
