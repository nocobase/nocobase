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
  actorOf,
  BareIdempotencyKeyHeader,
  describeUserAudit,
  handleUsersApiError,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  requireUserPermission,
  submitUserChange,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `POST /api/users/{userId}/enable`: lets a disabled user sign in again. */
const usersEnableUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users/:userId/enable',
      requireSignIn(container),
      describeUserAudit('enableUser'),
      requireUserPermission('enable'),
      describeRoute({
        tags: ['Users'],
        summary: 'Enable a user',
        operationId: 'usersEnableUser',
        ...cliRoute({
          command: 'user enable',
          flags: { userId: { name: 'user' } },
        }),
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'A role scope refuses the caller acting on this account (`FAILED_PRECONDITION`, the reason the scope chose).',
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', UserParams),
      apiValidator('header', BareIdempotencyKeyHeader),
      async (context) => {
        const { userId } = context.req.valid('param');
        const user = await submitUserChange(container, context, null, (users) =>
          users.enable(userId, actorOf(context)),
        );
        logUserSecurityEvent(container, context, 'user.enable', userId);
        return context.json({ data: user });
      },
    ),
  );

export default usersEnableUser;
