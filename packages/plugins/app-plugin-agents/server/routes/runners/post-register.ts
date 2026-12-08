import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runnerRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  RegisterResponseSchema,
  domainRouter,
  protocolHeader,
  tags,
  LenientRegisterSchema,
} = runnerRoutes;
type Agents = runnerRoutes.Agents;

type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  return router.post(
    '/agents/runners/register',
    describeRoute({
      tags,
      summary: 'Register a runner',
      operationId: 'agentsRunnerRegister',
      // Runner protocol: only a runner calls it.
      ...cliRoute(false),
      description:
        'Registers the host as a runner with the one-time registration token in the body (no other credential), and answers the runner key every later runner request sends in `x-nocobase-runner-key`. A runner of a protocol this application does not serve still registers, and is shown as needing an upgrade.',
      security: [],
      parameters: [protocolHeader],
      responses: {
        200: dataResponse(RegisterResponseSchema),
        401: apiErrorResponse(
          401,
          'The registration token is unknown, used or expired (`REGISTRATION_TOKEN_INVALID`).',
        ),
        500: apiErrorResponse(500),
      },
    }),
    apiValidator('json', LenientRegisterSchema),
    async (context) =>
      context.json({
        data: await services.runners.register(context.req.valid('json')),
      }),
  );
}
/** POST /api/agents/runners/register. */
const agentsRunnerRegister: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerRegister;
