import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
const {
  tags,
  RegistrationTokenListQuery,
  RegistrationTokenSummarySchema,
  caller,
} = runnerAdminRoutes;

/** GET /api/me/agents/runners/registrationTokens. */
const agentsPersonalListRunnerRegistrationTokens: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners/registrationTokens',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: List usable runner registration tokens',
        operationId: 'agentsPersonalListRunnerRegistrationTokens',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(RegistrationTokenSummarySchema.clone()),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RegistrationTokenListQuery.clone()),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');
        const result = await services.runners.listRegistrationTokens({
          ...query,
          createdById: who.userId,
        });
        return context.json({
          data: result.data,
          meta: { total: result.total, ...query },
        });
      },
    );
  });

export default agentsPersonalListRunnerRegistrationTokens;
