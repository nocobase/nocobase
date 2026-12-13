import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { runnerListItem, ACTIVE, runsRepo, tags, RunnerListItemSchema } =
  runnerAdminRoutes;
type Runner = runnerAdminRoutes.Runner;
type RunnerListItem = runnerAdminRoutes.RunnerListItem;

/** GET /api/me/agents/runners. */
const agentsPersonalListRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerRights, takesOf, summarizeRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: List runners',
        operationId: 'agentsPersonalListRunners',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(RunnerListItemSchema.clone()),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const userId = context.get('caller').userId;
        const all = (
          await services.runners.list({ workspaceDetails: false })
        ).filter((runner) => runner.ownerUserId === userId);
        const conn = services.tx.read();
        const inactive = await services.people.inactive(conn, [
          ...new Set(
            all.flatMap((runner) =>
              runner.ownerUserId ? [runner.ownerUserId] : [],
            ),
          ),
        ]);
        const jobs = await services.slots.jobsByRunner(conn);
        const runs = await runsRepo(conn).findMany({
          filter: (f) =>
            f.or([...ACTIVE.map((status) => f.string('status').eq(status))]),
          select: (s) => s.fields('runnerId', 'tool'),
        });
        const held = new Map<
          string,
          { runs: number; jobs: number; byTool: Record<string, number> }
        >(
          all.map((runner) => [
            runner.id,
            {
              runs: 0,
              jobs: jobs.get(runner.id) ?? 0,
              byTool: {},
            },
          ]),
        );
        for (const run of runs) {
          const item = run.runnerId ? held.get(run.runnerId) : undefined;
          if (item) {
            item.runs++;
            if (run.tool)
              item.byTool[run.tool] = (item.byTool[run.tool] ?? 0) + 1;
          }
        }
        const visible: Runner[] = [];
        for (const runner of all)
          if ((await runnerRights(context, runner, inactive)).see)
            visible.push(runner);
        const takes = await takesOf(visible);
        const now = services.clock.now().getTime();
        const data = await Promise.all(
          visible.map(async (runner): Promise<RunnerListItem> => {
            const summary = await summarizeRunner(context, runner, takes, {
              held,
              inactive,
            });
            return runnerListItem(summary, now);
          }),
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsPersonalListRunners;
