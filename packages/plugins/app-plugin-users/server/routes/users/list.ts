import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUsersApiError,
  ListUsersQuery,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  userView,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `GET /api/users`: a page of users. */
const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        tags: ['Users'],
        summary: 'List users',
        operationId: 'usersListUsers',
        ...cliRoute({
          action: 'users/view',
          command: 'user list',
          flags: { pageSize: { name: 'limit' } },
          columns: ['id', 'name', 'email', 'disabledAt', 'createdAt'],
        }),
        description:
          '`q` searches name, username and email. `roleScope` and `role` filter by an assigned role and must be given together.',
        responses: {
          200: listResponse(ManagedUserSchema, UsersPageMeta),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'Only one of `roleScope` and `role` is given, or the role scope does not exist (`INVALID_ROLE_SCOPE_VALUE`, `ROLE_SCOPE_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('query', ListUsersQuery),
      async (context) => {
        const { q, ...filters } = context.req.valid('query');
        const page = await users.list(
          {
            ...filters,
            ...(q === undefined ? {} : { search: q }),
          },
          context.get('userPolicies')[0],
        );
        return context.json({
          data: page.items.map((user) => userView(context, user)),
          meta: { page: page.page, pageSize: page.pageSize, total: page.total },
        });
      },
    );
  });

export default usersListUsers;
