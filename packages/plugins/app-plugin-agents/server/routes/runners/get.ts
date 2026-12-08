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
const {
  runnerListItem,
  domainRouter,
  ACTIVE,
  runsRepo,
  tags,
  RunnerListItemSchema,
} = runnerAdminRoutes;
type Runner = runnerAdminRoutes.Runner;
type RunnerListItem = runnerAdminRoutes.RunnerListItem;
type Agents = runnerAdminRoutes.Agents;

type AdminEnv = runnerAdminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerRights, takesOf, summarizeRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.get(
    '/agents/runners',
    guard,
    describeRoute({
      tags,
      summary: 'List runners',
      operationId: 'agentsListRunners',
      ...cliRoute({
        command: 'runtime list',
        columns: [
          'id',
          'name',
          'status',
          'ownerName',
          'trust',
          'activeRuns',
          'workspaceUsage.count',
          'workspaceUsage.unpushedCount',
          'workspaceUsage.disk.freeBytes',
        ],
      }),
      description:
        "Every runner for a reader of runners or of agents (`agents.runners` or `agents.agents` read); otherwise the caller's own. Workspace usage contains totals only; use runtime workspaces (GET /agents/runners/:runnerId/workspaces) for directory diagnostics. Quota carries only tool quota marks and usage whose reset has not passed, with the pause thresholds; the runtime's own read has the rest.",
      responses: {
        200: listResponse(RunnerListItemSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const all = await services.runners.list({ workspaceDetails: false });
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
}
/** GET /api/agents/runners. */
const agentsListRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsListRunners;
