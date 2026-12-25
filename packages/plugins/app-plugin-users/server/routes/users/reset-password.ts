import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  actorOf,
  BareIdempotencyKeyHeader,
  describeUserAudit,
  handleUsersApiError,
  logUserSecurityEvent,
  requireSignIn,
  guardUsers,
  ResetUserPasswordInput,
  submitUserChange,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `POST /api/users/{userId}/resetPassword`: replaces a user's password. */
const usersResetUserPassword: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users/:userId/resetPassword',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('resetUserPassword'),
      guardUsers(container, 'resetPassword'),
      describeRoute({
        tags: ['Users'],
        summary: "Reset a user's password",
        operationId: 'usersResetUserPassword',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/resetPassword',
          requiresAll: ['users/view'],
          command: 'user reset-password',
          flags: { userId: { name: 'user' }, password: { prompt: true } },
        }),
        responses: {
          204: emptyResponse('The password was replaced.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The password is too short or too long (`PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`), or a role scope refuses the caller acting on this account (`FAILED_PRECONDITION`).',
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', UserParams),
      apiValidator('header', BareIdempotencyKeyHeader),
      apiValidator('json', ResetUserPasswordInput),
      async (context) => {
        const { userId } = context.req.valid('param');
        const input = context.req.valid('json');
        await submitUserChange(container, context, input, async (users) => {
          await users.resetPassword(userId, input.password, actorOf(context));
          return null;
        });
        logUserSecurityEvent(container, context, 'user.password.reset', userId);
        return context.body(null, 204);
      },
    ),
  );

export default usersResetUserPassword;
