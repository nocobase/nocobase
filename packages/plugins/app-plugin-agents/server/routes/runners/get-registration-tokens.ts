import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
type Agents = runnerAdminRoutes.Agents;
const {
  domainRouter,
  tags,
  RegistrationTokenListQuery,
  RegistrationTokenSummarySchema,
  caller,
} = runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.get(
    '/agents/runners/registrationTokens',
    guard,
    describeRoute({
      tags,
      summary: 'List usable runner registration tokens',
      operationId: 'agentsListRunnerRegistrationTokens',
      ...cliRoute({
        command: 'runtime token list',
        columns: ['id', 'createdById', 'trust', 'expiresAt'],
      }),
      description:
        'Unused, unexpired token metadata, without secrets or hashes. Managers of runners see all tokens; other signed-in callers see their own.',
      responses: {
        200: listResponse(RegistrationTokenSummarySchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RegistrationTokenListQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      const result = await services.runners.listRegistrationTokens({
        ...query,
        ...((await can(who, 'agents.runners', 'manage'))
          ? {}
          : { createdById: who.userId }),
      });
      return context.json({
        data: result.data,
        meta: { total: result.total, ...query },
      });
    },
  );
}
/** GET /api/agents/runners/registrationTokens. */
const agentsListRunnerRegistrationTokens: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsListRunnerRegistrationTokens;
