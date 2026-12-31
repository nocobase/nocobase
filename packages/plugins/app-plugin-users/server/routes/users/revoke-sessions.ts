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
  submitUserChange,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `POST /api/users/{userId}/revokeSessions`: signs a user out of every session. */
const usersRevokeUserSessions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users/:userId/revokeSessions',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('revokeUserSessions'),
      guardUsers(container, 'revokeSessions'),
      describeRoute({
        tags: ['Users'],
        summary: 'Sign a user out of every session',
        operationId: 'usersRevokeUserSessions',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/revokeSessions',
          requiresAll: ['users/view'],
          command: 'user revoke-sessions',
          flags: { userId: { name: 'user' } },
          confirm: 'Sign this user out of every session?',
        }),
        responses: {
          204: emptyResponse('Every session of the user was revoked.'),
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
        await submitUserChange(container, context, null, async (users) => {
          await users.revokeSessions(userId, actorOf(context));
          return null;
        });
        logUserSecurityEvent(
          container,
          context,
          'user.sessions.revoke',
          userId,
        );
        return context.body(null, 204);
      },
    ),
  );

export default usersRevokeUserSessions;
