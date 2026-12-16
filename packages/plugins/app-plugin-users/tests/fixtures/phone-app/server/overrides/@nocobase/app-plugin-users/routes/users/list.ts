// A copy of @nocobase/app-plugin-users server/routes/users/list.ts as an application ejects it, changed to return `phone`.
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
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  handleUsersApiError,
  ListUsersQuery,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

const PhoneUserSchema = ManagedUserSchema.extend({
  phone: z.string().nullable(),
});

/** `GET /api/users`: a page of users. */
const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    const database = container.resolve(databaseManagerToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users',
      requireSignIn(container),
      guardUsers(container, 'view'),
      describeRoute({
        tags: ['Users'],
        summary: 'List users',
        operationId: 'usersListUsers',
        ...cliRoute({
          command: 'user list',
          flags: { pageSize: { name: 'limit' } },
          columns: ['id', 'name', 'email', 'disabledAt', 'createdAt'],
        }),
        description:
          '`q` searches name, username and email. `roleScope` and `role` filter by an assigned role and must be given together.',
        responses: {
          200: listResponse(PhoneUserSchema, UsersPageMeta),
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
        const ids = page.items.map((user) => user.id);
        const phones = ids.length
          ? await database
              .connection()
              .query.selectFrom<{ userId: string; phone: string | null }>(
                'userProfiles',
              )
              .select(['userId', 'phone'])
              .where('userId', 'in', ids)
              .execute()
          : [];
        return context.json({
          data: page.items.map((user) => ({
            ...user,
            phone: phones.find((row) => row.userId === user.id)?.phone ?? null,
          })),
          meta: { page: page.page, pageSize: page.pageSize, total: page.total },
        });
      },
    );
  });

export default usersListUsers;
