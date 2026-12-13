import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUserScopeApiError,
  requireSignIn,
  requireUserPermission,
  UserScopeTypeSchema,
  UserScopeTypesMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/**
 * `GET /api/users/scopes/types`: the condition types a user scope can use. Whoever may list the application's people
 * (`read` on `user`) may configure and preview user scopes.
 */
const usersListScopeTypes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUserScopeApiError).get(
      '/users/scopes/types',
      requireSignIn(container, { scopedKeys: true }),
      requireUserPermission('read', '*'),
      describeRoute({
        tags: ['Users'],
        summary: 'List the condition types a user scope can use',
        operationId: 'usersListScopeTypes',
        ...cliRoute({
          command: 'user scope types',
          columns: ['key', 'title'],
          action: 'user/read',
        }),
        description:
          'The built-in `users` and `role` types and every type another plugin registered on the server. A bounded list, not paged.',
        responses: {
          200: listResponse(UserScopeTypeSchema, UserScopeTypesMeta),
          ...apiErrorResponses,
        },
      }),
      (context) => {
        const data = container.resolve(userScopeServiceToken).list();
        return context.json({ data, meta: { total: data.length } });
      },
    ),
  );

export default usersListScopeTypes;
