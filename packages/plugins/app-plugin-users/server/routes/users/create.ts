import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { getRequestLocale } from '@nocobase/i18n/server';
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
  CreateUserInput,
  describeUserAudit,
  handleUsersApiError,
  IdempotencyKeyHeader,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  guardUsers,
  userView,
  submitUserChange,
} from '@nocobase/app-plugin-users/server/route-kit';

/** `POST /api/users`: creates a user with their role scopes. */
const usersCreateUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users',
      requireSignIn(container, { scopedKeys: true }),
      describeUserAudit('createUser'),
      guardUsers(container, 'create'),
      guardUsers(container, 'assignRole'),
      describeRoute({
        tags: ['Users'],
        summary: 'Create a user',
        operationId: 'usersCreateUser',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/create',
          requiresAll: ['users/view', 'users/assignRole'],
          command: 'user create',
          flags: { password: { prompt: true } },
          examples: [
            'user create --name Ann --email ann@example.com --password <password>',
          ],
        }),
        description:
          'Requires both the `create` and the `assignRole` actions. A role scope marked `requiredOnCreate` must be given in `roleScopes`.',
        responses: {
          201: dataResponse(ManagedUserSchema, 'The created user.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The username breaks the username rules (`INVALID_USERNAME`, with a field violation on `username`), the password is too short or too long (`PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`), a role scope does not exist or is missing (`ROLE_SCOPE_NOT_FOUND`, `ROLE_SCOPE_REQUIRED`), a role value is invalid (`INVALID_ROLE_SCOPE_VALUE`), or a protected role cannot be assigned here (`PROTECTED_ROLE_ASSIGNMENT`).',
          ),
          409: apiErrorResponse(
            409,
            'A user with this email or username already exists (`USER_IDENTITY_CONFLICT`).',
          ),
        },
      }),
      apiValidator('header', IdempotencyKeyHeader),
      apiValidator('json', CreateUserInput),
      async (context) => {
        const input = context.req.valid('json');
        // Stays false when a retry only answers the first result.
        let created = false;
        const user = await submitUserChange(
          container,
          context,
          input,
          async (users) => {
            const result = await users.create(input);
            created = true;
            return result;
          },
        );
        // After the commit and without waiting: whether the email could be sent does not affect the account.
        if (created)
          void container
            .resolve(authenticationToken)
            .sendVerificationEmail(user.id, {
              locale: getRequestLocale(context),
            });
        logUserSecurityEvent(container, context, 'user.create', user.id, {
          roleScopes: Object.keys(input.roleScopes ?? {}).sort(),
        });
        return context.json({ data: userView(context, user) }, 201);
      },
    ),
  );

export default usersCreateUser;
