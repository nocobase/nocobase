import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runnerAdminRoutes.Agents;
const {
  domainRouter,
  tags,
  RunnerRecentRunSchema,
  RunnerRunsQuery,
  RunnerRunsPageMetaSchema,
  caller,
  conversationLabel,
} = runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, notVisible, visibleRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.get(
    '/agents/runners/:runnerId/runs',
    guard,
    describeRoute({
      tags,
      summary: "List a runner's recent runs",
      operationId: 'agentsListRunnerRuns',
      ...cliRoute({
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
}
/** GET /api/agents/runners/:runnerId/runs. */
const agentsListRunnerRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsListRunnerRuns;
