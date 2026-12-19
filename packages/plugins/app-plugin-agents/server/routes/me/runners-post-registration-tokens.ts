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
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  forbidden,
  tags,
  RegistrationTokenInputSchema,
  RegistrationTokenSchema,
  caller,
} = runnerAdminRoutes;

/** POST /api/me/agents/runners/registrationTokens. */
const agentsPersonalCreateRunnerRegistrationToken: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).post(
      '/me/agents/runners/registrationTokens',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Create a runner registration token',
        operationId: 'agentsPersonalCreateRunnerRegistrationToken',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          201: dataResponse(RegistrationTokenSchema.clone(), 'Created.'),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', RegistrationTokenInputSchema.clone()),
      async (context) => {
        const who = caller(context);
        const input = context.req.valid('json');
        if (input.trust === 'team')
          throw forbidden('Personal runners cannot be shared.');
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

export default agentsPersonalCreateRunnerRegistrationToken;
