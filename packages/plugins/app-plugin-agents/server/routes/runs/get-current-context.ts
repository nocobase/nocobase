import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runRoutes.Agents;
const {
  RUN_SELF_ACTION,
  domainRouter,
  runTokenSecurity,
  tags,
  RunContextSchema,
} = runRoutes;

type RunEnv = runRoutes.RunEnv;
export function createRoute(services: Agents): Hono<RunEnv> {
  const router = domainRouter<RunEnv>();

  const { runToken, runTokenErrors } = runRoutes.runRequestHelpers(services);

  return router.get(
    '/agents/runs/current/context',
    runToken,
    describeRoute({
      tags,
      summary: "Get the context of the token's run",
      operationId: 'agentsGetCurrentRunContext',
      description:
        "The context the run's subject assembles for it now; its fields depend on the subject kind.",
      security: runTokenSecurity,
      responses: {
        200: dataResponse(RunContextSchema),
        404: apiErrorResponse(
          404,
          'The subject has no context to give (`RUN_CONTEXT_NOT_FOUND`).',
        ),
        ...runTokenErrors,
      },
      ...cliRoute({ command: 'run context', action: RUN_SELF_ACTION }),
    }),
    async (context) =>
      context.json({ data: await services.runs.context(context.get('run')) }),
  );
}
/** GET /api/agents/runs/current/context. */
const agentsGetCurrentRunContext: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsGetCurrentRunContext;
