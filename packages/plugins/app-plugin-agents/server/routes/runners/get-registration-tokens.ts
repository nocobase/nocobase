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
  personOrRunSecurity,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, RegistrationTokenListQuery, RegistrationTokenSummarySchema } =
  runnerAdminRoutes;

/** GET /api/settings/agents/runners/registrationTokens. */
const agentsListRunnerRegistrationTokens: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runners/registrationTokens',
      requireRunnerAdmin(container, 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List usable runner registration tokens',
        operationId: 'agentsListRunnerRegistrationTokens',
        ...cliRoute({
          action: 'agents.runners/read',
          command: 'runtime token list',
          columns: ['id', 'createdById', 'trust', 'expiresAt'],
        }),
        description:
          'Unused, unexpired token metadata, without secrets or hashes. Requires agents.runners read.',
        responses: {
          200: listResponse(RegistrationTokenSummarySchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RegistrationTokenListQuery),
      async (context) => {
        const query = context.req.valid('query');
        const result = await services.runners.listRegistrationTokens({
          ...query,
        });
        return context.json({
          data: result.data,
          meta: { total: result.total, ...query },
        });
      },
    );
  });

export default agentsListRunnerRegistrationTokens;
