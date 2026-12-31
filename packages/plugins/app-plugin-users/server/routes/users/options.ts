import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUsersApiError,
  requireSignIn,
  guardUsers,
  UserManagementOptionsSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `GET /api/users/options`: the role scopes and roles the user form offers. */
const usersListUserOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users/options',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        tags: ['Users'],
        summary: 'List the role scopes and roles a user can be assigned',
        operationId: 'usersListUserOptions',
        ...cliRoute({
          action: 'users/view',
          command: 'user options',
        }),
        responses: {
          200: dataResponse(UserManagementOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => context.json({ data: await users.options() }),
    );
  });

export default usersListUserOptions;
