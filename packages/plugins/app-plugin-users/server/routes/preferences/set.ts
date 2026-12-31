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
import {
  handleUsersApiError,
  PreferenceInput,
  PreferenceParams,
  preferenceErrorResponses,
  preferenceOwnerOf,
  UserPreferenceSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userPreferencesServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `PUT /api/users/me/preferences/{key}`: stores one of the signed-in person's preferences. */
const usersSetMyPreference: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).put(
      '/users/me/preferences/:key',
      container.resolve(authenticationToken).required(),
      requireSignInSession(),
      describeRoute({
        tags: ['Users'],
        security: [{ cookieAuth: [] }],
        summary: 'Set one of my preferences',
        operationId: 'usersSetMyPreference',
        ...cliRoute({ command: 'user preference set' }),
        description:
          'Set a preference for the signed-in person. expectedUserId optionally prevents writes queued under a previous account.',
        responses: {
          200: dataResponse(UserPreferenceSchema),
          ...preferenceErrorResponses,
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
        },
      }),
      apiValidator('param', PreferenceParams),
      apiValidator('json', PreferenceInput),
      async (context) => {
        const { key } = context.req.valid('param');
        const { value, expectedUserId } = context.req.valid('json');
        await container
          .resolve(userPreferencesServiceToken)
          .set(preferenceOwnerOf(context, expectedUserId), key, value);
        return context.json({ data: { value } });
      },
    ),
  );

export default usersSetMyPreference;
