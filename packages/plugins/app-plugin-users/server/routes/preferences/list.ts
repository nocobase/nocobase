import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  handleUsersApiError,
  preferenceOwnerOf,
  UserPreferencesSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userPreferencesServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/**
 * `GET /api/users/me/preferences`: the signed-in person's own preferences. No grant is needed, since nobody reaches
 * anyone else's; `required()` refuses scoped and service keys, and requireSignInSession refuses all other keys.
 */
const usersListMyPreferences: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).get(
      '/users/me/preferences',
      container.resolve(authenticationToken).required(),
      requireSignInSession(),
      describeRoute({
        tags: ['Users'],
        security: [{ cookieAuth: [] }],
        summary: 'List my preferences',
        operationId: 'usersListMyPreferences',
        ...cliRoute({ command: 'user preference list' }),
        description:
          "The signed-in person's own preferences; API keys are refused.",
        responses: {
          200: dataResponse(UserPreferencesSchema),
          400: apiErrorResponse(400),
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
          401: apiErrorResponse(401),
          403: apiErrorResponse(403),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator(
        'query',
        z.object({
          expectedUserId: z
            .string()
            .min(1)
            .optional()
            .describe(
              'Refuse the read if the authenticated user changed before it reached the server.',
            ),
        }),
      ),
      async (context) =>
        context.json({
          data: await container
            .resolve(userPreferencesServiceToken)
            .list(
              preferenceOwnerOf(
                context,
                context.req.valid('query').expectedUserId,
              ),
            ),
        }),
    ),
  );

export default usersListMyPreferences;
