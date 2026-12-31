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
  authorizeUserUpdate,
  describeUserAudit,
  handleUsersApiError,
  IdempotencyKeyHeader,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  userView,
  submitUserChange,
  UpdateUserInput,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `PATCH /api/users/{userId}`: changes a user's profile and role scopes in one transaction. */
const usersUpdateUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).patch(
      '/users/:userId',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('updateUser'),
      guardUsers(container, ['edit', 'assignRole']),
      describeRoute({
        tags: ['Users'],
        summary: 'Update a user',
        operationId: 'usersUpdateUser',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/view',
          requiresAny: ['users/edit', 'users/assignRole'],
          command: 'user update',
          flags: { userId: { name: 'user' } },
        }),
        description:
          'Changes name, username or email with `edit` permission. `username: null` removes the username. Optional `roleScopes` requires `assignRole`; all submitted profile fields and role scopes commit or roll back together, and omitted scopes stay unchanged.',
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The username breaks the username rules (`INVALID_USERNAME`, with a field violation on `username`), or a role scope refuses the caller acting on this account (`FAILED_PRECONDITION`, the reason the scope chose).',
          ),
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'Another user already has this email or username (`USER_IDENTITY_CONFLICT`).',
          ),
        },
      }),
      apiValidator('param', UserParams),
      apiValidator('header', IdempotencyKeyHeader),
      apiValidator('json', UpdateUserInput),
      async (context) => {
        const { userId } = context.req.valid('param');
        const input = context.req.valid('json');
        await authorizeUserUpdate(context, userId, input);
        const user = await submitUserChange(
          container,
          context,
          input,
          (users) => users.update(userId, input, actorOf(context)),
        );
        logUserSecurityEvent(container, context, 'user.update', userId);
        for (const [roleScope, value] of Object.entries(input.roleScopes ?? {}))
          logUserSecurityEvent(container, context, 'user.role.update', userId, {
            roleScope,
            roles: typeof value === 'string' ? [value] : [...value],
          });
        return context.json({ data: userView(context, user) });
      },
    ),
  );

export default usersUpdateUser;
