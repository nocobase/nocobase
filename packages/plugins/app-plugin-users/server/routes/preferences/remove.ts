import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUsersApiError,
  PreferenceParams,
  preferenceErrorResponses,
  preferenceOwnerOf,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userPreferencesServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `DELETE /api/users/me/preferences/{key}`: removes one of the signed-in person's preferences. */
const usersRemoveMyPreference: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).delete(
      '/users/me/preferences/:key',
      container.resolve(authenticationToken).required(),
      requireSignInSession(),
      describeRoute({
        tags: ['Users'],
        security: [{ cookieAuth: [] }],
        summary: 'Remove one of my preferences',
        operationId: 'usersRemoveMyPreference',
        ...cliRoute({ command: 'user preference delete' }),
        responses: {
          204: emptyResponse('The preference was removed.'),
          ...preferenceErrorResponses,
        },
      }),
      apiValidator('param', PreferenceParams),
      async (context) => {
        await container
          .resolve(userPreferencesServiceToken)
          .remove(preferenceOwnerOf(context), context.req.valid('param').key);
        return context.body(null, 204);
      },
    ),
  );

export default usersRemoveMyPreference;
