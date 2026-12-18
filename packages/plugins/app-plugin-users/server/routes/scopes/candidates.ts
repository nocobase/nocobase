import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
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
  handleUserScopeApiError,
  ListUserScopeCandidatesQuery,
  requireSignIn,
  guardUsers,
  toUserScopeUser,
  UserScopeUserSchema,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `GET /api/users/scopes/candidates`: the enabled people a user scope can name, searched by name or looked up by id. */
const usersListScopeCandidates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUserScopeApiError).get(
      '/users/scopes/candidates',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'view'),
      describeRoute({
        tags: ['Users'],
        summary: 'Search the people a user scope can name',
        operationId: 'usersListScopeCandidates',
        ...cliRoute({
          command: 'user scope candidates',
          columns: ['id', 'name', 'email'],
          action: 'users/view',
        }),
        description:
          'Enabled people, by name, for choosing specific users. `ids` looks up the named people instead, in the order given, for labelling a saved selection; absent and disabled accounts are left out.',
        responses: {
          200: listResponse(UserScopeUserSchema, UsersPageMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ListUserScopeCandidatesQuery),
      async (context) => {
        const { page, pageSize, q, ids } = context.req.valid('query');
        const requested = ids
          ?.split(',')
          .map((id) => id.trim())
          .filter(Boolean);
        const userIds = requested && [...new Set(requested)].slice(0, 100);
        const result = await container
          .resolve(userAdministrationServiceToken)
          .list(
            {
              ...(userIds
                ? {
                    userIds,
                    pageSize: 100,
                  }
                : { page, pageSize, search: q, sort: 'name' as const }),
              status: 'enabled',
              kind: 'person',
            },
            context.get('userPolicies')[0],
          );
        const items = userIds
          ? userIds.flatMap((id) => {
              const user = result.items.find((item) => item.id === id);
              return user ? [user] : [];
            })
          : result.items;
        return context.json({
          data: items.map(toUserScopeUser),
          meta: {
            page: result.page,
            pageSize: result.pageSize,
            total: result.total,
          },
        });
      },
    ),
  );

export default usersListScopeCandidates;
