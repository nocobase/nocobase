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
  actorOf,
  BareIdempotencyKeyHeader,
  describeUserAudit,
  handleUsersApiError,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  userView,
  submitUserChange,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `POST /api/users/{userId}/enable`: lets a disabled user sign in again. */
const usersEnableUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users/:userId/enable',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('enableUser'),
      guardUsers(container, 'enable'),
      describeRoute({
        tags: ['Users'],
        summary: 'Enable a user',
        operationId: 'usersEnableUser',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/enable',
          requiresAll: ['users/view'],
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
        return context.json({ data: userView(context, user) });
      },
    ),
  );

export default usersEnableUser;
