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
import { getRequestLocale } from '@nocobase/i18n/server';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  actorOf,
  describeInvitationAudit,
  handleUsersApiError,
  InviteUsersInput,
  logUserSecurityEvent,
  requireSignIn,
  requireInvitationRoleAccess,
  requireRoleDelegation,
  guardUsers,
  UserInvitationResultSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `POST /api/users/invitations`: invites people by email. */
const usersInviteUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).post(
      '/users/invitations',
      requireSignIn(container, { scopedKeys: true }),
      describeInvitationAudit('inviteUsers'),
      guardUsers(container, 'invite'),
      describeRoute({
        tags: ['Users'],
        summary: 'Invite people by email',
        operationId: 'usersInviteUsers',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/invite',
          requiresAll: ['users/view'],
          command: 'user invitation create',
          columns: [
            'email',
            'outcome',
            'invitationId',
            'emailSent',
            'inviteUrl',
          ],
          examples: ['user invitation create --emails ann@example.com'],
        }),
        description:
          'Requires the `invite` action, and full-directory `assignRole` access when `roleScopes` is given. An address that already has an account gets nothing and is reported as `existingUser`.',
        responses: {
          409: apiErrorResponse(
            409,
            'An account still reserves this address (USER_IDENTITY_CONFLICT).',
          ),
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
        if (roleScopes) {
          await requireInvitationRoleAccess(context);
          await requireRoleDelegation(container, context, roleScopes.app);
        }
        const invitedBy = actorOf(context);
        // The inviter's interface language, when the application mounts the i18n middleware.
        const inviterLocale = getRequestLocale(context);
        const results = await users.invite({
          emails,
          invitedBy,
          ...(roleScopes ? { roleScopes } : {}),
          ...(locale ? { locale } : {}),
          ...(inviterLocale ? { inviterLocale } : {}),
          origin: new URL(context.req.url).origin,
        });
        logUserSecurityEvent(container, context, 'user.invite', invitedBy, {
          invited: results.length,
        });
        return context.json({ data: results }, 201);
      },
    );
  });

export default usersInviteUsers;
