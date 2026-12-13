import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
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
  preferenceErrorResponses,
  preferenceOwnerOf,
  PreferencesInput,
  UserPreferencesSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userPreferencesServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `PATCH /api/users/me/preferences`: stores several of the signed-in person's preferences at once. */
const usersUpdateMyPreferences: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).patch(
      '/users/me/preferences',
      container.resolve(authenticationToken).required(),
      requireSignInSession(),
      describeRoute({
        tags: ['Users'],
        security: [{ cookieAuth: [] }],
        summary: 'Set several of my preferences',
        operationId: 'usersUpdateMyPreferences',
        ...cliRoute({ command: 'user preference update', bodyFile: 'file' }),
        description:
          'Stores each given key in one transaction and answers every preference.',
        responses: {
          200: dataResponse(UserPreferencesSchema),
          ...preferenceErrorResponses,
        },
      }),
      apiValidator('json', PreferencesInput),
      async (context) => {
        const preferences = container.resolve(userPreferencesServiceToken);
        const owner = preferenceOwnerOf(context);
        await preferences.setMany(owner, context.req.valid('json'));
        return context.json({ data: await preferences.list(owner) });
      },
    ),
  );

export default usersUpdateMyPreferences;
