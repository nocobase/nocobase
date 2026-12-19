// A copy of @nocobase/app-plugin-users server/routes/users/create.ts as an application ejects it, changed to accept and
// return `phone`, kept in the application's `userProfiles` table and written in the transaction that creates the user.
// The form sends what its input holds, so an empty phone is accepted and means none, as `null` does.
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
import { z } from 'zod';
import {
  CreateUserInput,
  describeUserAudit,
  handleUsersApiError,
  IdempotencyKeyHeader,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  requireUserPermission,
  submitUserChange,
} from '@nocobase/app-plugin-users/server/route-kit';

const PhoneUserSchema = ManagedUserSchema.extend({
  phone: z.string().nullable(),
});
const CreatePhoneUserInput = CreateUserInput.extend({
  phone: z.string().max(32).nullable().optional(),
});

/** `POST /api/users`: creates a user with their role scopes. */
const usersCreateUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).post(
      '/users',
      requireSignIn(container),
      describeUserAudit('createUser'),
      requireUserPermission('create', '*'),
      requireUserPermission('assign-role', '*'),
      describeRoute({
        tags: ['Users'],
        summary: 'Create a user',
        operationId: 'usersCreateUser',
        ...cliRoute({
          command: 'user create',
          flags: { password: { prompt: true } },
          examples: [
            'user create --name Ann --email ann@example.com --password <password>',
          ],
        }),
        description:
          'Requires both the `create` and the `assign-role` actions. A role scope marked `requiredOnCreate` must be given in `roleScopes`.',
        responses: {
          201: dataResponse(PhoneUserSchema, 'The created user.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The password is too short or too long (`PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`), a role scope does not exist or is missing (`ROLE_SCOPE_NOT_FOUND`, `ROLE_SCOPE_REQUIRED`), a role value is invalid (`INVALID_ROLE_SCOPE_VALUE`), or a protected role cannot be assigned here (`PROTECTED_ROLE_ASSIGNMENT`).',
          ),
          409: apiErrorResponse(
            409,
            'A user with this email or username already exists (`USER_IDENTITY_CONFLICT`).',
          ),
        },
      }),
      apiValidator('header', IdempotencyKeyHeader),
      apiValidator('json', CreatePhoneUserInput),
      async (context) => {
        const { phone: submitted, ...input } = context.req.valid('json');
        const phone = submitted || null;
        const user = await submitUserChange(
          container,
          context,
          context.req.valid('json'),
          async (users, transaction) => {
            const created = await users.create(input);
            if (phone !== null)
              await transaction.query
                .insertInto('userProfiles')
                .values({ userId: created.id, phone })
                .execute();
            return { ...created, phone };
          },
          { transaction: true },
        );
        logUserSecurityEvent(container, context, 'user.create', user.id, {
          roleScopes: Object.keys(input.roleScopes ?? {}).sort(),
        });
        return context.json({ data: user }, 201);
      },
    ),
  );

export default usersCreateUser;
