// A copy of @nocobase/app-plugin-users server/routes/users/get.ts as an application ejects it, changed to return `phone`.
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  handleUsersApiError,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

const PhoneUserSchema = ManagedUserSchema.extend({
  phone: z.string().nullable(),
});

/** `GET /api/users/{userId}`: one user with their role scopes. */
const usersGetUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    const database = container.resolve(databaseManagerToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users/:userId',
      requireSignIn(container),
      guardUsers(container, 'view'),
      describeRoute({
        tags: ['Users'],
        summary: 'Get a user',
        operationId: 'usersGetUser',
        responses: {
          200: dataResponse(PhoneUserSchema),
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
        const row = await database
          .connection()
          .query.selectFrom<{ phone: string | null }>('userProfiles')
          .select(['phone'])
          .where('userId', '=', user.id)
          .executeTakeFirst();
        return context.json({ data: { ...user, phone: row?.phone ?? null } });
      },
    );
  });

export default usersGetUser;
