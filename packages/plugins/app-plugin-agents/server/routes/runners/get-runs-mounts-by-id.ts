import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { MountBundleSchema, notFound, RunMountParams, report } =
  runnerRunsRoutes;

/** GET /api/agents/runners/runs/:runId/mounts/:name. */
const agentsRunnerGetRunMount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).get(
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
  });

export default agentsRunnerGetRunMount;
