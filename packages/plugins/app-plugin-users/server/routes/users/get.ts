import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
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
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  userView,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `GET /api/users/{userId}`: one user with their role scopes. */
const usersGetUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users/:userId',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        tags: ['Users'],
        summary: 'Get a user',
        operationId: 'usersGetUser',
        ...cliRoute({
          command: 'user get',
          flags: { userId: { name: 'user' } },
          action: 'users/view',
        }),
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The user does not exist (`USER_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', UserParams),
      async (context) => {
        const user = await users.get(
          context.req.valid('param').userId,
          context.get('userPolicies')[0],
        );
        return context.json({
          data: userView(context, user),
        });
      },
    );
  });

export default usersGetUser;
