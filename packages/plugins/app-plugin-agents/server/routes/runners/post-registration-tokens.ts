import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, RegistrationTokenInputSchema, RegistrationTokenSchema, caller } =
  runnerAdminRoutes;

/** POST /api/settings/agents/runners/registrationTokens. */
const agentsCreateRunnerRegistrationToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).post(
      '/settings/agents/runners/registrationTokens',
      requireRunnerAdmin(container, 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Create a runner registration token',
        operationId: 'agentsCreateRunnerRegistrationToken',
        ...cliRoute({
          action: 'agents.runners/manage',
          command: 'runtime token create',
          examples: ['runtime token create --trust team'],
        }),
        description:
          'A one-time token the install script registers a runner with; the token is shown only in this answer. Requires `agents.runners` manage.',
        responses: {
          201: dataResponse(RegistrationTokenSchema, 'Created.'),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', RegistrationTokenInputSchema),
      async (context) => {
        const who = caller(context);
        const input = context.req.valid('json');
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
  });

export default agentsCreateRunnerRegistrationToken;
