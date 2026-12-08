import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runnerAdminRoutes.Agents;
const {
  forbidden,
  domainRouter,
  tags,
  RegistrationTokenInputSchema,
  RegistrationTokenSchema,
  caller,
} = runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.post(
    '/agents/runners/registrationTokens',
    guard,
    describeRoute({
      tags,
      summary: 'Create a runner registration token',
      operationId: 'agentsCreateRunnerRegistrationToken',
      ...cliRoute({
        command: 'runtime token create',
        examples: ['runtime token create --trust team'],
      }),
      description:
        'A one-time token the install script registers a runner with; the token is shown only in this answer. Anyone signed in may add a personal runner; a runner shared with all users (`trust: team`) needs `agents.runners` manage.',
      responses: {
        201: dataResponse(RegistrationTokenSchema, 'Created.'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', RegistrationTokenInputSchema),
    async (context) => {
      const who = caller(context);
      const input = context.req.valid('json');
      if (
        input.trust === 'team' &&
        !(await can(who, 'agents.runners', 'manage'))
      )
        throw forbidden(
          'Adding a runner shared with all users needs agents.runners manage permission.',
        );
      return context.json(
        {
          data: await services.runners.createRegistrationToken(
            who.userId,
            input,
          ),
        },
        201,
      );
    },
  );
}
/** POST /api/agents/runners/registrationTokens. */
const agentsCreateRunnerRegistrationToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsCreateRunnerRegistrationToken;
