import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
type RunnerHeldItem = runnerAdminRoutes.RunnerHeldItem;
type Agents = runnerAdminRoutes.Agents;
const { domainRouter, tags, RunnerHeldItemSchema, caller, conversationLabel } =
  runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, notVisible, visibleRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.get(
    '/agents/runners/:runnerId/work',
    guard,
    describeRoute({
      tags,
      summary: 'List the work a runner holds',
      operationId: 'agentsListRunnerWork',
      ...cliRoute({
        command: 'runtime work',
        args: ['runnerId'],
        flags: { runnerId: { name: 'runtime' } },
        columns: ['id', 'kind', 'title', 'status', 'startedAt'],
      }),
      description:
        'Its runs as the caller may see them, then its jobs, while they are dispatched or running.',
      responses: {
        200: listResponse(RunnerHeldItemSchema),
        ...apiErrorResponses,
        404: notVisible,
      },
    }),
    runnerParam,
    async (context) => {
      const runner = await visibleRunner(context);
      const runs = await services.runnerView.held(
        runner,
        caller(context).userId,
        conversationLabel(context),
      );
      const jobs = (
        await services.jobs.list({ runnerId: runner.id, limit: 200 })
      ).filter(
        (job) => job.status === 'dispatched' || job.status === 'running',
      );
      const data: RunnerHeldItem[] = [
        ...runs,
        ...jobs.map((job) => ({
          id: job.id,
          kind: 'job' as const,
          title: job.title ?? job.kind,
          status: job.status as RunnerHeldItem['status'],
          startedAt: job.startedAt ?? job.dispatchedAt,
          path: null,
        })),
      ];
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/runners/:runnerId/work. */
const agentsListRunnerWork: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsListRunnerWork;
