import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { RunSelfSchema, RUN_SELF_ACTION, domainRouter, runTokenSecurity, tags } =
  runRoutes;
type Agents = runRoutes.Agents;

type RunEnv = runRoutes.RunEnv;
export function createRoute(services: Agents): Hono<RunEnv> {
  const router = domainRouter<RunEnv>();

  const { runToken, runTokenErrors } = runRoutes.runRequestHelpers(services);

  return router.get(
    '/agents/runs/current',
    runToken,
    describeRoute({
      tags,
      summary: 'Get the run the token belongs to',
      operationId: 'agentsGetCurrentRun',
      description:
        "What the agent's CLI asks about its own run: the run, its agent, subject and the person who woke it. Includes freshSession, a boolean that is true only when dispatched to start an independent tool session. With --json, read result.data.freshSession before reviewing.",
      security: runTokenSecurity,
      responses: { 200: dataResponse(RunSelfSchema), ...runTokenErrors },
      ...cliRoute({ command: 'run self', action: RUN_SELF_ACTION }),
    }),
    async (context) =>
      context.json({ data: await services.runs.self(context.get('run')) }),
  );
}
/** GET /api/agents/runs/current. */
const agentsGetCurrentRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsGetCurrentRun;
