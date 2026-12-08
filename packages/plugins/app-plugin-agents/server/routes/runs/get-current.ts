import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { RunSelfSchema, RUN_SELF_ACTION, runTokenSecurity, tags } = runRoutes;

/** GET /api/agents/runs/current. */
const agentsGetCurrentRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runToken, runTokenErrors } = runRoutes.runRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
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
  });

export default agentsGetCurrentRun;
