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
import { i18nToken } from '@nocobase/app-server/i18n';
import { getRequestLocale, resolveRequestLocale } from '@nocobase/i18n/server';
import { Hono } from 'hono';
import {
  actorOf,
  BareIdempotencyKeyHeader,
  DeleteUserQuery,
  describeUserAudit,
  handleUsersApiError,
  logUserSecurityEvent,
  requireSignIn,
  guardUsers,
  submitUserChange,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `DELETE /api/users/{userId}`: deletes a user, when the application has configured deletion. */
const usersDeleteUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).delete(
      '/users/:userId',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('deleteUser'),
      guardUsers(container, 'delete'),
      describeRoute({
        tags: ['Users'],
        summary: 'Delete a user',
        operationId: 'usersDeleteUser',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/delete',
          requiresAll: ['users/view'],
          command: 'user delete',
          flags: {
            userId: { name: 'user' },
            confirm: { description: '`true`, to confirm deleting the user.' },
          },
          examples: ['user delete u-12 --confirm true'],
        }),
        description: 'Requires `confirm=true`.',
        responses: {
          204: emptyResponse('The user was deleted.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The application has not configured user deletion (`USER_DELETION_NOT_CONFIGURED`), the caller deletes their own account (`SELF_DELETE_NOT_ALLOWED`), a role scope refuses, or the user is the last assignment of a Permission Set that must stay in use (`LAST_ASSIGNMENT`); all `FAILED_PRECONDITION`.',
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', UserParams),
      apiValidator('header', BareIdempotencyKeyHeader),
      apiValidator('query', DeleteUserQuery),
      async (context) => {
        const { userId } = context.req.valid('param');
        // The account removal hooks record their changes in the deleting person's language.
        const locale =
          getRequestLocale(context) ??
          (container.has(i18nToken)
            ? await resolveRequestLocale(container.resolve(i18nToken), context)
            : undefined);
        await submitUserChange(
          container,
          context,
          context.req.valid('query'),
          async (users) => {
            await users.remove(userId, actorOf(context), locale);
            return null;
          },
        );
        logUserSecurityEvent(container, context, 'user.delete', userId);
        return context.body(null, 204);
      },
    ),
  );

export default usersDeleteUser;
