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
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  tags,
  RunnerRecentRunSchema,
  RunnerRunsQuery,
  RunnerRunsPageMetaSchema,
  caller,
  conversationLabel,
} = runnerAdminRoutes;

/** GET /api/settings/agents/runners/:runnerId/runs. */
const agentsListRunnerRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runners/:runnerId/runs',
      requireRunnerAdmin(container, 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List a runner's recent runs",
        operationId: 'agentsListRunnerRuns',
        ...cliRoute({
          action: 'agents.runners/read',
          command: 'runtime runs',
          args: ['runnerId'],
          flags: { runnerId: { name: 'runtime' } },
          columns: ['id', 'title', 'status', 'createdAt'],
        }),
        description:
          'Twenty runs ordered by startedAt descending then id descending, with null start times last. Pass meta.nextCursor for the next page; meta.total is the exact run count. Private run links are hidden from other viewers.',
        responses: {
          200: listResponse(RunnerRecentRunSchema, RunnerRunsPageMetaSchema),
          ...apiErrorResponses,
          404: notVisible,
        },
      }),
      runnerParam,
      apiValidator('query', RunnerRunsQuery),
      async (context) => {
        const runner = await visibleRunner(context);
        const page = await services.runnerView.recent(
          runner,
          caller(context).userId,
          context.req.valid('query').cursor,
          conversationLabel(context),
        );
        return context.json(page);
      },
    );
  });

export default agentsListRunnerRuns;
