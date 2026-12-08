import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import {
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { MountBundleSchema, notFound, RunMountParams, report, domainRouter } =
  runnerRunsRoutes;
type Agents = runnerRunsRoutes.Agents;

type RunnerEnv = runnerRunsRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  return router.get(
    '/agents/runners/runs/:runId/mounts/:name',
    runnerAuthentication(services),
    requireServedRunner,
    report(
      'agentsRunnerGetRunMount',
      "Download one of a run's mounts",
      MountBundleSchema,
      {
        description:
          'The files its provider offered the run at the claim, while the runner holds the run.',
      },
    ),
    apiValidator('param', RunMountParams),
    async (context) => {
      const runner = context.get('runner');
      const { runId, name } = context.req.valid('param');
      await services.reports.holds(runner, runId);
      const provider = services.mounts.get(name);
      const bundle = provider
        ? await provider.bundle(services.tx.read(), { runId })
        : null;
      if (!bundle) throw notFound('Mount');
      return context.json({ data: bundle });
    },
  );
}
/** GET /api/agents/runners/runs/:runId/mounts/:name. */
const agentsRunnerGetRunMount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetRunMount;
