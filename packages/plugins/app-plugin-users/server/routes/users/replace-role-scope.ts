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
  ReplaceUserRoleScopeInput,
  requireSignIn,
  guardUsers,
  userView,
  submitUserChange,
  UserRoleScopeParams,
} from '@nocobase/app-plugin-users/server/route-kit';

/**
 * `PUT /api/users/{userId}/roleScopes/{scope}`. A role scope is a singleton configuration of the user: exactly one value
 * per `(userId, scope)`, which always exists (unassigned is a value too) and is always written whole. Replacing a
 * singleton is the one case the HTTP API rules keep PUT for; there are no fields to merge, so PATCH would mean the same
 * thing less precisely.
 */
const usersReplaceUserRoleScope: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).put(
      '/users/:userId/roleScopes/:scope',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('replaceUserRoles'),
      guardUsers(container, 'assignRole'),
      describeRoute({
        tags: ['Users'],
        summary: "Replace a user's roles in one role scope",
        operationId: 'usersReplaceUserRoleScope',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/assignRole',
          requiresAll: ['users/view'],
          command: 'user role-scope set',
          flags: { userId: { name: 'user' } },
        }),
        description:
          'A `single` scope takes one role; a `multiple` scope takes a list without duplicates, which may be empty for an optional scope.',
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The value does not fit the scope or names an unknown role (`INVALID_ROLE_SCOPE_VALUE`), a protected role cannot be assigned or removed here (`PROTECTED_ROLE_ASSIGNMENT`), or a role scope refuses the caller acting on this account (`FAILED_PRECONDITION`).',
          ),
          404: apiErrorResponse(
            404,
            'The user or the role scope does not exist (`USER_NOT_FOUND`, `ROLE_SCOPE_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', UserRoleScopeParams),
      apiValidator('header', BareIdempotencyKeyHeader),
      apiValidator('json', ReplaceUserRoleScopeInput),
      async (context) => {
        const { userId, scope } = context.req.valid('param');
        const { value } = context.req.valid('json');
        const user = await submitUserChange(
          container,
          context,
          { scope, value },
          (users) =>
            users.replaceRoleScope(userId, scope, value, actorOf(context)),
        );
        logUserSecurityEvent(container, context, 'user.role.update', userId, {
          roleScope: scope,
          roles: typeof value === 'string' ? [value] : [...value],
        });
        return context.json({ data: userView(context, user) });
      },
    ),
  );

export default usersReplaceUserRoleScope;
