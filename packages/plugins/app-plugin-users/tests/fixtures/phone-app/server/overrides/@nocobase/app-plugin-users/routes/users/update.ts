// A copy of @nocobase/app-plugin-users server/routes/users/update.ts as an application ejects it, changed to accept and
// return `phone`, kept in the application's `userProfiles` table and written in the transaction that updates the user.
// An absent phone keeps the stored one; an empty one, as the form sends for a cleared input, and `null` clear it.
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
  actorOf,
  authorizeUserUpdate,
  describeUserAudit,
  handleUsersApiError,
  IdempotencyKeyHeader,
  logUserSecurityEvent,
  ManagedUserSchema,
  requireSignIn,
  requireUserPermission,
  submitUserChange,
  UpdateUserInput,
  UserParams,
} from '@nocobase/app-plugin-users/server/route-kit';

const PhoneUserSchema = ManagedUserSchema.extend({
  phone: z.string().nullable(),
});
const UpdatePhoneUserInput = UpdateUserInput.extend({
  phone: z.string().max(32).nullable().optional(),
});

/** `PATCH /api/users/{userId}`: changes a user's profile and role scopes in one transaction. */
const usersUpdateUser: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(handleUsersApiError).patch(
      '/users/:userId',
      requireSignIn(container),
      describeUserAudit('updateUser'),
      requireUserPermission(['update', 'assign-role']),
      describeRoute({
        tags: ['Users'],
        summary: 'Update a user',
        operationId: 'usersUpdateUser',
        ...cliRoute({
          command: 'user update',
          flags: { userId: { name: 'user' } },
        }),
        description:
          'Changes name, username or email with `update` permission. `username: null` removes the username. Optional `roleScopes` requires `assign-role`; all submitted profile fields and role scopes commit or roll back together, and omitted scopes stay unchanged.',
        responses: {
          200: dataResponse(PhoneUserSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'A role scope refuses the caller acting on this account (`FAILED_PRECONDITION`, the reason the scope chose).',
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
      apiValidator('json', UpdatePhoneUserInput),
      async (context) => {
        const { userId } = context.req.valid('param');
        const { phone, ...input } = context.req.valid('json');
        await authorizeUserUpdate(context, userId, context.req.valid('json'));
        const user = await submitUserChange(
          container,
          context,
          context.req.valid('json'),
          async (users, transaction) => {
            const updated = await users.update(userId, input, actorOf(context));
            const profiles = transaction.query;
            const stored = await profiles
              .selectFrom<{ phone: string | null }>('userProfiles')
              .select(['phone'])
              .where('userId', '=', userId)
              .executeTakeFirst();
            if (phone === undefined)
              return { ...updated, phone: stored?.phone ?? null };
            const value = phone || null;
            if (stored)
              await profiles
                .updateTable('userProfiles')
                .set({ phone: value })
                .where('userId', '=', userId)
                .execute();
            else if (value !== null)
              await profiles
                .insertInto('userProfiles')
                .values({ userId, phone: value })
                .execute();
            return { ...updated, phone: value };
          },
          { transaction: true },
        );
        logUserSecurityEvent(container, context, 'user.update', userId);
        for (const [roleScope, value] of Object.entries(input.roleScopes ?? {}))
          logUserSecurityEvent(container, context, 'user.role.update', userId, {
            roleScope,
            roles: typeof value === 'string' ? [value] : [...value],
          });
        return context.json({ data: user });
      },
    ),
  );

export default usersUpdateUser;
