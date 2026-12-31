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

/** `POST /api/users/{userId}/disable`: stops a user from signing in. */
const usersDisableUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users/:userId/disable',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('disableUser'),
      guardUsers(container, 'disable'),
      describeRoute({
        tags: ['Users'],
        summary: 'Disable a user',
        operationId: 'usersDisableUser',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/disable',
          requiresAll: ['users/view'],
          command: 'user disable',
          flags: { userId: { name: 'user' } },
          confirm: 'Disable this user? They are signed out everywhere.',
        }),
        description: 'A disabled user can no longer sign in.',
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'A role scope refuses, or the user is the last assignment of a Permission Set that must stay in use (`LAST_ASSIGNMENT`); both `FAILED_PRECONDITION`.',
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', UserParams),
      apiValidator('header', BareIdempotencyKeyHeader),
      async (context) => {
        const { userId } = context.req.valid('param');
        const user = await submitUserChange(container, context, null, (users) =>
          users.disable(userId, actorOf(context)),
        );
        logUserSecurityEvent(container, context, 'user.disable', userId);
        return context.json({ data: userView(context, user) });
      },
    ),
  );

export default usersDisableUser;
