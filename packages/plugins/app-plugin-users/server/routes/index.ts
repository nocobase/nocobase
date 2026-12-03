import { auditOperationName } from '../audit-operation-name.js';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import {
  authenticationToken,
  UserAdministrationError,
  userAdministrationServiceToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  ApiError,
  apiErrorHandler,
  executeIdempotentMutation,
  repositoryIdempotencyToken,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  listResponse,
  type ApiErrorStatus,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import { PermissionSetLastAssignmentError } from '@nocobase/authorization/permission-sets';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { getRequestLocale } from '@nocobase/i18n/server';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import { UserPreferenceError } from '../preferences/service.js';

import {
  UserManagementError,
  UserRoleScopeError,
  UserScopeError,
  userManagementServiceToken,
  userPreferencesServiceToken,
  userScopeServiceToken,
} from '../tokens.js';
import {
  CreateUserInput,
  DeleteUserQuery,
  ListUsersQuery,
  ManagedUserSchema,
  ReplaceUserRoleScopeInput,
  ResetUserPasswordInput,
  UpdateUserInput,
  UserManagementOptionsSchema,
  UserParams,
  UserRoleScopeParams,
  AcceptInvitationInput,
  InvitationParams,
  ResendInvitationQuery,
  InvitationTokenInput,
  InviteUsersInput,
  PreferenceInput,
  PreferenceParams,
  PreferencesInput,
  UsersPageMeta,
  AcceptedInvitationSchema,
  InvitationsMeta,
  PublicUserInvitationSchema,
  UserInvitationResultSchema,
  UserInvitationSchema,
  UserPreferenceSchema,
  UserPreferencesSchema,
  ListUserScopeCandidatesQuery,
  ResolveUserScopeInput,
  ResolvedUserScopeSchema,
  UserScopeTypeSchema,
  UserScopeTypesMeta,
  UserScopeUserSchema,
  type UserScopeUserView,
} from './schemas.js';

const tags = ['Users'];

/** The caller's interface language as the i18n middleware resolved it, when the application mounts one. */
function inviterLocale(context: Context): { inviterLocale?: string } {
  const locale = getRequestLocale(context);
  return locale ? { inviterLocale: locale } : {};
}

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    const routes = new Hono<AuthorizationEnv>();
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const users = container.resolve(userManagementServiceToken);
    const userAudit = (operation: Parameters<typeof auditOperationName>[0]) =>
      describeAudit({
        operationName: auditOperationName(operation),
        resource: 'user',
        target: (context) => ({
          collection: 'user',
          key: context.req.param('userId'),
        }),
        resolveTargets: ({ response }, context) => ({
          collection: 'user',
          key:
            context.req.param('userId') ??
            auditRecordKey(response, 'data', 'id'),
        }),
      });
    const invitationAudit = (
      operation: Parameters<typeof auditOperationName>[0],
    ) =>
      describeAudit({
        operationName: auditOperationName(operation),
        redact: { fields: ['inviteUrl'] },
        target: (context) => ({
          collection: 'userInvitations',
          key: context.req.param('invitationId'),
        }),
        resolveTargets: ({ response }, context) => ({
          collection: 'userInvitations',
          key:
            context.req.param('invitationId') ??
            auditRecordKey(response, 'data', 'id'),
        }),
      });
    const submit = async <T>(
      context: import('hono').Context<AuthorizationEnv>,
      input: unknown,
      execute: (service: typeof users) => Promise<T>,
    ): Promise<T> => {
      const protection = container.has(repositoryIdempotencyToken)
        ? container.resolve(repositoryIdempotencyToken)
        : undefined;
      const key = context.req.header('Idempotency-Key');
      if (!protection || (!protection.required && !key)) {
        if (key)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'users',
            reason: 'IDEMPOTENCY_UNAVAILABLE',
            message: 'Operation receipts are unavailable.',
          });
        return execute(users);
      }
      if (!key)
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'users',
          reason: 'OPERATION_KEY_REQUIRED',
          message: 'Standard writes require an Idempotency-Key header.',
        });
      const principal = await protection.principal(context);
      if (!principal)
        throw new ApiError({
          status: 'PERMISSION_DENIED',
          domain: 'users',
          reason: 'PRINCIPAL_REQUIRED',
          message: 'An authenticated principal is required.',
        });
      const result = await executeIdempotentMutation({
        connection: container.resolve(databaseManagerToken).connection(),
        key,
        principal,
        operation: `${context.req.method} ${new URL(context.req.url).pathname}`,
        input,
        authorize: () => undefined,
        authorizeReplay: async () => {
          const userId = context.req.param('userId');
          await requireUserAction(context, userId ?? '*', 'read');
          if (userId && context.req.method !== 'DELETE') {
            if (context.req.method === 'PATCH') {
              if (
                !input ||
                typeof input !== 'object' ||
                !('roleScopes' in input) ||
                Object.keys(input).some((key) => key !== 'roleScopes')
              )
                await users.assertCanAdminister(
                  userId,
                  actorOf(context),
                  'update',
                );
              if (input && typeof input === 'object' && 'roleScopes' in input)
                await users.assertCanAdminister(
                  userId,
                  actorOf(context),
                  'assign-role',
                );
            } else {
              const action = context.req.path.includes('/roleScopes/')
                ? 'assign-role'
                : context.req.path.endsWith('/resetPassword')
                  ? 'reset-password'
                  : context.req.path.endsWith('/revokeSessions')
                    ? 'revoke-sessions'
                    : context.req.path.endsWith('/disable')
                      ? 'disable'
                      : 'enable';
              await users.assertCanAdminister(userId, actorOf(context), action);
            }
          }
        },
        execute: (transaction) => execute(users.withConnection(transaction)),
      });
      context.header('Idempotency-Replayed', String(result.replayed));
      return result.data;
    };
    const securityLogger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('security')
      : undefined;

    routes.onError((error, context) =>
      apiErrorHandler(toUsersApiError(error) ?? error, context),
    );

    routes.use('*', authentication.required(), authorization.middleware());

    // Fixed segments are registered before `/:userId`, which would otherwise match them.
    routes.get(
      '/options',
      allowed('read', '*'),
      describeRoute({
        tags,
        summary: 'List the role scopes and roles a user can be assigned',
        operationId: 'usersListUserOptions',
        ...cliRoute({ command: 'user options' }),
        responses: {
          200: dataResponse(UserManagementOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => context.json({ data: await users.options() }),
    );
    // Pending and expired invitations only, a bounded list: accepted and revoked ones drop out.
    routes.get(
      '/invitations',
      allowed('invite', '*'),
      describeRoute({
        tags,
        summary: 'List pending and expired invitations',
        operationId: 'usersListInvitations',
        ...cliRoute({
          command: 'user invitation list',
          columns: ['id', 'email', 'status', 'invitedBy.name', 'expiresAt'],
        }),
        description:
          'Accepted and revoked invitations drop out, so the list is bounded and not paged.',
        responses: {
          200: listResponse(UserInvitationSchema, InvitationsMeta),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await users.listInvitations();
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/invitations',
      invitationAudit('inviteUsers'),
      allowed('invite', '*'),
      describeRoute({
        tags,
        summary: 'Invite people by email',
        operationId: 'usersInviteUsers',
        ...cliRoute({
          command: 'user invitation create',
          columns: [
            'email',
            'outcome',
            'invitationId',
            'emailSent',
            'emailError',
            'inviteUrl',
          ],
          examples: ['user invitation create --emails ann@example.com'],
        }),
        description:
          'Requires the `invite` action, and `assign-role` as well when `roleScopes` is given. An address that already has an account gets nothing and is reported as `existingUser`.',
        responses: {
          201: dataResponse(
            z.array(UserInvitationResultSchema),
            'One result per address.',
          ),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'An address is invalid (`INVALID_INVITATION`), or a role scope or role value is invalid.',
          ),
        },
      }),
      apiValidator('json', InviteUsersInput),
      async (context) => {
        const { emails, roleScopes, locale } = context.req.valid('json');
        if (roleScopes) await requireUserAction(context, '*', 'assign-role');
        const invitedBy = context.get('authz').identity.principal.id;
        const results = await users.invite({
          emails,
          invitedBy,
          ...(roleScopes ? { roleScopes } : {}),
          ...(locale ? { locale } : {}),
          ...inviterLocale(context),
          origin: new URL(context.req.url).origin,
        });
        logSecurityEvent(securityLogger, context, 'user.invite', invitedBy, {
          invited: results.length,
        });
        return context.json({ data: results }, 201);
      },
    );

    routes.post(
      '/invitations/:invitationId/resend',
      invitationAudit('resendInvitation'),
      allowed('invite', '*'),
      describeRoute({
        tags,
        summary: 'Send an invitation again',
        operationId: 'usersResendInvitation',
        ...cliRoute({
          command: 'user invitation resend',
          flags: { invitationId: { name: 'invitation' } },
        }),
        responses: {
          200: dataResponse(UserInvitationResultSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'The invitation is no longer pending (`INVITATION_CLOSED`).',
          ),
        },
      }),
      apiValidator('param', InvitationParams),
      apiValidator('query', ResendInvitationQuery),
      async (context) => {
        const { invitationId } = context.req.valid('param');
        const invitation = await users.getInvitation(invitationId);
        if (!invitation)
          throw new UserManagementError(
            'INVITATION_NOT_FOUND',
            'This invitation does not exist.',
            404,
          );
        const sendEmail = context.req.valid('query').sendEmail !== 'false';
        const own =
          invitation.invitedBy.id ===
          context.get('authz').identity.principal.id;
        // Plugin-owned credentials must be retrieved through their domain's authorization checks.
        const canReturnLink = own && Object.keys(invitation.data).length === 0;
        if (!canReturnLink && !sendEmail)
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            domain: 'users',
            reason: 'INVITATION_LINK_FORBIDDEN',
            message:
              'Only the original inviter can retrieve a link through the originating application.',
          });
        if (own && Object.keys(invitation.roleScopes).length > 0)
          await requireUserAction(context, '*', 'assign-role');
        const result = await users.resendInvitation(invitationId, {
          sendEmail,
          ...inviterLocale(context),
          origin: new URL(context.req.url).origin,
        });
        return context.json({
          // Failed delivery must not bypass the credential authorization boundary either.
          data: canReturnLink ? result : { ...result, inviteUrl: undefined },
        });
      },
    );

    routes.delete(
      '/invitations/:invitationId',
      allowed('invite', '*'),
      describeRoute({
        tags,
        summary: 'Revoke an invitation',
        operationId: 'usersRevokeInvitation',
        ...cliRoute({
          command: 'user invitation delete',
          flags: { invitationId: { name: 'invitation' } },
          confirm: 'Revoke this invitation? Its link stops working.',
        }),
        responses: {
          204: emptyResponse('The invitation was revoked.'),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'The invitation is no longer pending (`INVITATION_CLOSED`).',
          ),
        },
      }),
      apiValidator('param', InvitationParams),
      async (context) => {
        await users.revokeInvitation(context.req.valid('param').invitationId);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/',
      allowed('read', '*'),
      describeRoute({
        tags,
        summary: 'List users',
        operationId: 'usersListUsers',
        ...cliRoute({
          command: 'user list',
          flags: { pageSize: { name: 'limit' } },
          columns: ['id', 'name', 'email', 'disabledAt', 'createdAt'],
        }),
        description:
          '`q` searches name, username and email. `roleScope` and `role` filter by an assigned role and must be given together.',
        responses: {
          200: listResponse(ManagedUserSchema, UsersPageMeta),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'Only one of `roleScope` and `role` is given, or the role scope does not exist (`INVALID_ROLE_SCOPE_VALUE`, `ROLE_SCOPE_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('query', ListUsersQuery),
      async (context) => {
        const { q, ...filters } = context.req.valid('query');
        const page = await users.list({
          ...filters,
          ...(q === undefined ? {} : { search: q }),
        });
        return context.json({
          data: page.items,
          meta: { page: page.page, pageSize: page.pageSize, total: page.total },
        });
      },
    );

    routes.post(
      '/',
      userAudit('createUser'),
      allowed('create', '*'),
      allowed('assign-role', '*'),
      describeRoute({
        tags,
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
          201: dataResponse(ManagedUserSchema, 'The created user.'),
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
      apiValidator(
        'header',
        z.object({
          'idempotency-key': z
            .string()
            .optional()
            .describe(
              'Required in strict operation receipt mode; reuse the original key and input for retry.',
            ),
        }),
      ),
      apiValidator('json', CreateUserInput),
      async (context) => {
        const input = context.req.valid('json');
        const user = await submit(context, input, (service) =>
          service.create(input),
        );
        logSecurityEvent(securityLogger, context, 'user.create', user.id, {
          roleScopes: Object.keys(input.roleScopes ?? {}).sort(),
        });
        return context.json({ data: user }, 201);
      },
    );

    routes.get(
      '/:userId',
      allowed('read'),
      describeRoute({
        tags,
        summary: 'Get a user',
        operationId: 'usersGetUser',
        responses: {
          200: dataResponse(ManagedUserSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The user does not exist (`USER_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', UserParams),
      async (context) =>
        context.json({
          data: await users.get(context.req.valid('param').userId),
        }),
    );

    routes.patch(
      '/:userId',
      userAudit('updateUser'),
      createMiddleware<AuthorizationEnv>(async (context, next) => {
        try {
          await requireUserAction(
            context,
            context.req.param('userId') ?? '',
            'update',
          );
        } catch (error) {
          if (!(error instanceof AuthorizationDeniedError)) throw error;
          await requireUserAction(
            context,
            context.req.param('userId') ?? '',
            'assign-role',
          );
        }
        await next();
      }),
      describeRoute({
        tags,
        summary: 'Update a user',
        operationId: 'usersUpdateUser',
        ...cliRoute({
          command: 'user update',
          flags: { userId: { name: 'user' } },
        }),
        description:
          'Changes name, username or email with `update` permission. `username: null` removes the username. Optional `roleScopes` requires `assign-role`; all submitted profile fields and role scopes commit or roll back together, and omitted scopes stay unchanged.',
        responses: {
          200: dataResponse(ManagedUserSchema),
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
      apiValidator(
        'header',
        z.object({
          'idempotency-key': z
            .string()
            .optional()
            .describe(
              'Required in strict operation receipt mode; reuse the original key and input for retry.',
            ),
        }),
      ),
      apiValidator('json', UpdateUserInput),
      async (context) => {
        const { userId } = context.req.valid('param');
        const input = context.req.valid('json');
        if (
          input.roleScopes === undefined ||
          Object.keys(input).some((key) => key !== 'roleScopes')
        )
          await requireUserAction(context, userId, 'update');
        if (input.roleScopes !== undefined)
          await requireUserAction(context, userId, 'assign-role');
        const user = await submit(context, input, (service) =>
          service.update(userId, input, actorOf(context)),
        );
        logSecurityEvent(securityLogger, context, 'user.update', userId);
        for (const [roleScope, value] of Object.entries(input.roleScopes ?? {}))
          logSecurityEvent(
            securityLogger,
            context,
            'user.role.update',
            userId,
            {
              roleScope,
              roles: typeof value === 'string' ? [value] : [...value],
            },
          );
        return context.json({ data: user });
      },
    );

    routes.delete(
      '/:userId',
      userAudit('deleteUser'),
      allowed('delete'),
      describeRoute({
        tags,
        summary: 'Delete a user',
        operationId: 'usersDeleteUser',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      apiValidator('query', DeleteUserQuery),
      async (context) => {
        const { userId } = context.req.valid('param');
        await submit(context, context.req.valid('query'), async (service) => {
          await service.remove(userId, actorOf(context));
          return null;
        });
        logSecurityEvent(securityLogger, context, 'user.delete', userId);
        return context.body(null, 204);
      },
    );

    routes.post(
      '/:userId/disable',
      userAudit('disableUser'),
      allowed('disable'),
      describeRoute({
        tags,
        summary: 'Disable a user',
        operationId: 'usersDisableUser',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      async (context) => {
        const { userId } = context.req.valid('param');
        const user = await submit(context, null, (service) =>
          service.disable(userId, actorOf(context)),
        );
        logSecurityEvent(securityLogger, context, 'user.disable', userId);
        return context.json({ data: user });
      },
    );

    routes.post(
      '/:userId/enable',
      userAudit('enableUser'),
      allowed('enable'),
      describeRoute({
        tags,
        summary: 'Enable a user',
        operationId: 'usersEnableUser',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      async (context) => {
        const { userId } = context.req.valid('param');
        const user = await submit(context, null, (service) =>
          service.enable(userId, actorOf(context)),
        );
        logSecurityEvent(securityLogger, context, 'user.enable', userId);
        return context.json({ data: user });
      },
    );

    // A role scope is a singleton configuration of the user: exactly one value per `(userId, scope)`, which always
    // exists (unassigned is a value too) and is always written whole. Replacing a singleton is the one case the HTTP
    // API rules keep PUT for; there are no fields to merge, so PATCH would mean the same thing less precisely.
    routes.put(
      '/:userId/roleScopes/:scope',
      userAudit('replaceUserRoles'),
      allowed('assign-role'),
      describeRoute({
        tags,
        summary: "Replace a user's roles in one role scope",
        operationId: 'usersReplaceUserRoleScope',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      apiValidator('json', ReplaceUserRoleScopeInput),
      async (context) => {
        const { userId, scope } = context.req.valid('param');
        const { value } = context.req.valid('json');
        const user = await submit(context, { scope, value }, (service) =>
          service.replaceRoleScope(userId, scope, value, actorOf(context)),
        );
        logSecurityEvent(securityLogger, context, 'user.role.update', userId, {
          roleScope: scope,
          roles: typeof value === 'string' ? [value] : [...value],
        });
        return context.json({ data: user });
      },
    );

    routes.post(
      '/:userId/resetPassword',
      userAudit('resetUserPassword'),
      allowed('reset-password'),
      describeRoute({
        tags,
        summary: "Reset a user's password",
        operationId: 'usersResetUserPassword',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      apiValidator('json', ResetUserPasswordInput),
      async (context) => {
        const { userId } = context.req.valid('param');
        await submit(context, context.req.valid('json'), async (service) => {
          await service.resetPassword(
            userId,
            context.req.valid('json').password,
            actorOf(context),
          );
          return null;
        });
        logSecurityEvent(
          securityLogger,
          context,
          'user.password.reset',
          userId,
        );
        return context.body(null, 204);
      },
    );

    routes.post(
      '/:userId/revokeSessions',
      userAudit('revokeUserSessions'),
      allowed('revoke-sessions'),
      describeRoute({
        tags,
        summary: 'Sign a user out of every session',
        operationId: 'usersRevokeUserSessions',
        ...cliRoute({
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
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      async (context) => {
        const { userId } = context.req.valid('param');
        await submit(context, null, async (service) => {
          await service.revokeSessions(userId, actorOf(context));
          return null;
        });
        logSecurityEvent(
          securityLogger,
          context,
          'user.sessions.revoke',
          userId,
        );
        return context.body(null, 204);
      },
    );

    // Public on purpose: the invitee has no account yet. The token (32 random
    // bytes, stored only as a hash) is the credential and opens one pending,
    // unexpired invitation; it travels in the body so request logs never
    // record it. Mounted before `/users`, so the guard above never runs here.
    const invitations = new Hono<AuthEnv>();
    invitations.onError((error, context) =>
      apiErrorHandler(
        toInvitationTokenError(error) ?? toUsersApiError(error) ?? error,
        context,
      ),
    );
    const closedInvitation = apiErrorResponse(
      400,
      'The invitation has expired, been accepted or been revoked (`INVITATION_EXPIRED`, `INVITATION_ACCEPTED`, `INVITATION_REVOKED`).',
    );
    invitations.post(
      '/lookup',
      describeAudit(false),
      describeRoute({
        tags,
        summary: 'Look up an invitation by its token',
        operationId: 'usersLookupInvitation',
        // The sign-up page's: the invitation link's token is the credential.
        ...cliRoute(false),
        description:
          'Public: the token from the invitation link is the credential. An unknown token is `400` with `INVITATION_NOT_FOUND` on `token`.',
        security: [],
        responses: {
          200: dataResponse(PublicUserInvitationSchema),
          400: closedInvitation,
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('json', InvitationTokenInput),
      async (context) =>
        context.json({
          data: await users.lookupInvitation(context.req.valid('json').token),
        }),
    );
    invitations.post(
      '/accept',
      authentication.optional(),
      describeRoute({
        tags,
        summary: 'Accept an invitation',
        operationId: 'usersAcceptInvitation',
        // The sign-up page's: accepting creates the account from the invitation link.
        ...cliRoute(false),
        description:
          'The token authorizes only this invitation. Creating an account requires `name` and `password` and accepts an optional `username` for sign-in. An existing account must be signed in as the invited user; its name, username and password remain unchanged.',
        security: [],
        responses: {
          200: dataResponse(AcceptedInvitationSchema),
          400: apiErrorResponse(
            400,
            'The invitation is unknown or closed, the account input is invalid, the invited account must sign in (`INVITATION_SIGN_IN_REQUIRED`).',
          ),
          ...apiErrorResponses,
          409: apiErrorResponse(
            409,
            'The new account conflicts with an existing email or username (`USER_IDENTITY_CONFLICT`). Choose another username and retry with the same invitation.',
          ),
        },
      }),
      apiValidator('json', AcceptInvitationInput),
      async (context) => {
        const auth = context.get('auth');
        if (
          auth &&
          (await authentication.isScopedSession(auth, context.req.raw))
        )
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            domain: 'authentication',
            reason: 'SCOPED_KEY_FORBIDDEN',
            message:
              'This endpoint does not accept scoped API keys or service-account keys.',
          });
        const accepted = await users.acceptInvitation(
          context.req.valid('json'),
          auth?.user.id,
        );
        securityLogger?.info(
          { event: 'user.invitation.accept', targetUserId: accepted.userId },
          'user.invitation.accept',
        );
        return context.json({
          data: {
            email: accepted.email,
            existingAccount: accepted.existingAccount,
          },
        });
      },
    );

    // The signed-in person's own preferences. No grant is needed: nobody reaches anyone else's. `required()` refuses a
    // scoped API key and a service account's key, so only a sign-in or a person's unscoped key reads or writes them.
    const preferences = new Hono<{
      Variables: { auth: { user: { id: string } } };
    }>();
    preferences.onError((error, context) =>
      apiErrorHandler(toUsersApiError(error) ?? error, context),
    );
    preferences.use('*', authentication.required());
    const preferenceService = () =>
      container.resolve(userPreferencesServiceToken);
    const ownerOf = (
      context: { get(key: 'auth'): { user: { id: string } } },
      expectedUserId?: string,
    ) => {
      const id = context.get('auth').user.id;
      if (expectedUserId !== undefined && expectedUserId !== id) {
        throw new ApiError({
          status: 'ABORTED',
          domain: 'users',
          reason: 'USER_PREFERENCE_IDENTITY_CHANGED',
          message: 'The signed-in account changed.',
        });
      }
      return id;
    };
    const preferenceErrors = {
      400: apiErrorResponse(
        400,
        'A key or value is invalid or too large, or there are too many preferences (`INVALID_PREFERENCE_KEY`, `INVALID_PREFERENCE_VALUE`, `TOO_MANY_PREFERENCES`).',
      ),
      401: apiErrorResponse(401),
      500: apiErrorResponse(500),
    };
    preferences.get(
      '/',
      describeRoute({
        tags,
        summary: 'List my preferences',
        operationId: 'usersListMyPreferences',
        ...cliRoute({ command: 'user preference list' }),
        description:
          "The signed-in person's own preferences; a scoped or service-account API key is refused.",
        responses: {
          200: dataResponse(UserPreferencesSchema),
          400: apiErrorResponse(400),
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
          401: apiErrorResponse(401),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator(
        'query',
        z.object({
          expectedUserId: z
            .string()
            .min(1)
            .optional()
            .describe(
              'Refuse the read if the authenticated user changed before it reached the server.',
            ),
        }),
      ),
      async (context) =>
        context.json({
          data: await preferenceService().list(
            ownerOf(context, context.req.valid('query').expectedUserId),
          ),
        }),
    );
    preferences.patch(
      '/',
      describeRoute({
        tags,
        summary: 'Set several of my preferences',
        operationId: 'usersUpdateMyPreferences',
        ...cliRoute({ command: 'user preference update', bodyFile: 'file' }),
        description:
          'Stores each given key in one transaction and answers every preference.',
        responses: {
          200: dataResponse(UserPreferencesSchema),
          ...preferenceErrors,
        },
      }),
      apiValidator('json', PreferencesInput),
      async (context) => {
        await preferenceService().setMany(
          ownerOf(context),
          context.req.valid('json'),
        );
        return context.json({
          data: await preferenceService().list(ownerOf(context)),
        });
      },
    );
    preferences.put(
      '/:key',
      describeRoute({
        tags,
        summary: 'Set one of my preferences',
        operationId: 'usersSetMyPreference',
        ...cliRoute({ command: 'user preference set' }),
        description:
          'Set a preference for the signed-in person. expectedUserId optionally prevents writes queued under a previous account.',
        responses: {
          200: dataResponse(UserPreferenceSchema),
          ...preferenceErrors,
          409: apiErrorResponse(
            409,
            'The authenticated user differs from expectedUserId (`USER_PREFERENCE_IDENTITY_CHANGED`).',
          ),
        },
      }),
      apiValidator('param', PreferenceParams),
      apiValidator('json', PreferenceInput),
      async (context) => {
        const { key } = context.req.valid('param');
        const { value, expectedUserId } = context.req.valid('json');
        await preferenceService().set(
          ownerOf(context, expectedUserId),
          key,
          value,
        );
        return context.json({ data: { value } });
      },
    );
    preferences.delete(
      '/:key',
      describeRoute({
        tags,
        summary: 'Remove one of my preferences',
        operationId: 'usersRemoveMyPreference',
        ...cliRoute({ command: 'user preference delete' }),
        responses: {
          204: emptyResponse('The preference was removed.'),
          ...preferenceErrors,
        },
      }),
      apiValidator('param', PreferenceParams),
      async (context) => {
        await preferenceService().remove(
          ownerOf(context),
          context.req.valid('param').key,
        );
        return context.body(null, 204);
      },
    );

    router.route('/users/me/preferences', preferences);
    router.route('/users/invitations', invitations);
    router.route('/users/scopes', userScopeRoutes(container));
    router.route('/users', routes);
    return router;
  });

/**
 * Configuring and previewing user scopes: who may list the application's people (`read` on `user`) may also see whom a
 * scope names. Server-side callers, such as an approval starting, use `userScopeServiceToken` and are not checked here.
 */
/** The business action of the user scope routes, the same `read` on `user` their middleware requires. */
const USER_READ_ACTION = 'user/read';

function userScopeRoutes(
  container: AppPluginApplication['container'],
): Hono<AuthorizationEnv> {
  const routes = new Hono<AuthorizationEnv>();
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  const scopes = () => container.resolve(userScopeServiceToken);
  const accounts = () => container.resolve(userAdministrationServiceToken);
  const view = (user: {
    id: string;
    name: string;
    username?: string;
    email: string;
  }): UserScopeUserView => ({
    id: user.id,
    name: user.name,
    ...(user.username ? { username: user.username } : {}),
    email: user.email,
  });

  routes.onError((error, context) =>
    apiErrorHandler(toUserScopeApiError(error) ?? error, context),
  );
  routes.use('*', authentication.required(), authorization.middleware());

  routes.get(
    '/types',
    allowed('read', '*'),
    describeRoute({
      tags,
      summary: 'List the condition types a user scope can use',
      operationId: 'usersListScopeTypes',
      ...cliRoute({
        command: 'user scope types',
        columns: ['key', 'title'],
        action: USER_READ_ACTION,
      }),
      description:
        'The built-in `users` and `role` types and every type another plugin registered on the server. A bounded list, not paged.',
      responses: {
        200: listResponse(UserScopeTypeSchema, UserScopeTypesMeta),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = scopes().list();
      return context.json({ data, meta: { total: data.length } });
    },
  );
  routes.get(
    '/candidates',
    allowed('read', '*'),
    describeRoute({
      tags,
      summary: 'Search the people a user scope can name',
      operationId: 'usersListScopeCandidates',
      ...cliRoute({
        command: 'user scope candidates',
        columns: ['id', 'name', 'email'],
        action: USER_READ_ACTION,
      }),
      description:
        'Enabled people, by name, for choosing specific users. `ids` looks up the named people instead, in the order given, for labelling a saved selection; absent and disabled accounts are left out.',
      responses: {
        200: listResponse(UserScopeUserSchema, UsersPageMeta),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListUserScopeCandidatesQuery),
    async (context) => {
      const { page, pageSize, q, ids } = context.req.valid('query');
      const userIds = ids
        ?.split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      const result = await accounts().list({
        ...(userIds
          ? { userIds: [...new Set(userIds)].slice(0, 100), pageSize: 100 }
          : { page, pageSize, search: q, sort: 'name' as const }),
        status: 'enabled',
        kind: 'person',
      });
      const items = userIds
        ? userIds.flatMap((id) => {
            const user = result.items.find((item) => item.id === id);
            return user ? [user] : [];
          })
        : result.items;
      return context.json({
        data: items.map(view),
        meta: {
          page: result.page,
          pageSize: result.pageSize,
          total: result.total,
        },
      });
    },
  );
  routes.post(
    '/resolve',
    allowed('read', '*'),
    describeRoute({
      tags,
      summary: 'Resolve a user scope into the people it names',
      operationId: 'usersResolveScope',
      ...cliRoute({
        command: 'user scope resolve',
        bodyFile: 'file',
        action: USER_READ_ACTION,
      }),
      description:
        'Resolves each condition in order and merges the results without duplicates, each person where they first appear; disabled accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`) a reference that no longer exists, such as a deleted role (`USER_SCOPE_REFERENCE_NOT_FOUND`), or a condition relative to a person resolved without one (`USER_SCOPE_SUBJECT_REQUIRED`) answers `400` with a field violation naming the condition. Conditions relative to a person, such as a department leader, resolve for `subjectId`, or for the signed-in user without it. Naming anyone other than the signed-in user also requires `update` on that user (`403` otherwise).',
      responses: {
        200: dataResponse(ResolvedUserScopeSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ResolveUserScopeInput),
    async (context) => {
      const {
        conditions,
        previewSize = 20,
        subjectId,
      } = context.req.valid('json');
      const principal = context.get('authz').identity.principal;
      const self = principal.type === 'user' ? principal.id : undefined;
      // Resolving for someone else can reveal what a type knows about them, such as whom they report to, so it takes
      // the same grant as changing that person's account; anyone who may read users may resolve for themselves.
      if (subjectId !== undefined && subjectId !== self)
        await requireUserAction(context, subjectId, 'update');
      const subject = subjectId ?? self;
      const userIds = await scopes().resolve(
        conditions,
        subject ? { subjectId: subject } : {},
      );
      const head = userIds.slice(0, previewSize);
      const found = head.length
        ? (
            await accounts().list({
              userIds: head,
              pageSize: Math.max(head.length, 1),
              kind: 'person',
            })
          ).items
        : [];
      const users = head.flatMap((id) => {
        const user = found.find((item) => item.id === id);
        return user ? [view(user)] : [];
      });
      return context.json({
        data: { userIds, total: userIds.length, users },
      });
    },
  );
  return routes;
}

function toUserScopeApiError(error: unknown): ApiError | undefined {
  if (!(error instanceof UserScopeError)) return undefined;
  const field =
    error.index === undefined
      ? 'conditions'
      : `conditions.${error.index}${error.field ? `.${error.field}` : ''}`;
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: error.code,
    domain: 'users',
    message: error.message,
    fieldViolations: [{ field, description: error.message }],
    cause: error,
  });
}

/**
 * The standard error for a domain error the user-management API raises, or `undefined` for anything else, which the
 * framework renders when it recognizes it and rethrows otherwise. A defect that surfaces as a `TypeError` therefore
 * reaches the caller as an internal error, never as invalid input.
 */
function toUsersApiError(error: unknown): ApiError | undefined {
  if (
    error instanceof UserManagementError ||
    error instanceof UserRoleScopeError
  )
    return new ApiError({
      status: statusOf(error.status),
      reason: error.code,
      domain: 'users',
      message: error.message,
      cause: error,
    });
  // Disabling or deleting an account can take away the last assignment of a Permission Set the application must keep
  // someone able to use.
  if (error instanceof PermissionSetLastAssignmentError)
    return new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'LAST_ASSIGNMENT',
      domain: 'authorization',
      message: error.message,
      cause: error,
    });
  if (error instanceof UserPreferenceError)
    return new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: error.code,
      domain: 'users',
      message: error.message,
      cause: error,
    });
  if (error instanceof UserAdministrationError)
    return new ApiError({
      status:
        error.code === 'USER_NOT_FOUND'
          ? 'NOT_FOUND'
          : error.code.endsWith('_CONFLICT')
            ? 'ALREADY_EXISTS'
            : 'INVALID_ARGUMENT',
      reason: error.code,
      domain: 'authentication',
      message: error.message,
      cause: error,
    });
  return undefined;
}

/** An unknown token names no invitation: the body refers to it, so it is invalid input rather than a missing URL. */
function toInvitationTokenError(error: unknown): ApiError | undefined {
  if (
    !(error instanceof UserManagementError) ||
    error.code !== 'INVITATION_NOT_FOUND'
  )
    return undefined;
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: error.code,
    domain: 'users',
    message: error.message,
    fieldViolations: [{ field: 'token', description: error.message }],
    cause: error,
  });
}

/**
 * `UserManagementError` and `UserRoleScopeError` carry the HTTP-style status a role scope chose. A `409` there means
 * the account's current state forbids the operation, which the standard body reports as `FAILED_PRECONDITION`.
 */
function statusOf(status: 400 | 404 | 409): ApiErrorStatus {
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'FAILED_PRECONDITION';
  return 'INVALID_ARGUMENT';
}

function logSecurityEvent(
  logger:
    | {
        info(
          bindings: Readonly<Record<string, unknown>>,
          message: string,
        ): void;
      }
    | undefined,
  context: {
    readonly res: Response;
    get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
  },
  event: string,
  targetUserId: string,
  details: Readonly<Record<string, unknown>> = {},
): void {
  if (context.res.headers.get('Idempotency-Replayed') === 'true') return;
  logger?.info(
    {
      event,
      actorId: context.get('authz').identity.principal.id,
      targetUserId,
      ...details,
    },
    event,
  );
}

/**
 * Authorizes `action` on the user the path names, or on every user, before the request's input is validated: a caller
 * without permission learns nothing about what a valid request looks like or which users exist.
 */
function allowed(
  action: string,
  target: '*' | 'path' = 'path',
): MiddlewareHandler<AuthorizationEnv> {
  return createMiddleware<AuthorizationEnv>(async (context, next) => {
    await requireUserAction(
      context,
      target === '*' ? '*' : (context.req.param('userId') ?? ''),
      action,
    );
    await next();
  });
}

/** The authenticated principal acting on an account, for the role scopes' target checks. */
function actorOf(context: {
  get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
}): string {
  return context.get('authz').identity.principal.id;
}

async function requireUserAction(
  context: {
    readonly res: Response;
    get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
  },
  userId: string,
  action: string,
): Promise<void> {
  await context.get('authz').require({
    resource: { type: 'user', id: userId },
    action,
  });
}

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];

export default routes;
