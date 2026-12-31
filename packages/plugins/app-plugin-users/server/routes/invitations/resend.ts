import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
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
import {
  actorOf,
  describeInvitationAudit,
  handleUsersApiError,
  InvitationParams,
  requireSignIn,
  requireInvitationRoleAccess,
  requireRoleDelegation,
  guardUsers,
  ResendInvitationQuery,
  UserInvitationResultSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import {
  UserManagementError,
  userManagementServiceToken,
} from '@nocobase/app-plugin-users/server/tokens';

/** `POST /api/users/invitations/{invitationId}/resend`: sends an invitation again, or returns its link. */
const usersResendInvitation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).post(
      '/users/invitations/:invitationId/resend',
      requireSignIn(container, { scopedKeys: true }),
      describeInvitationAudit('resendInvitation'),
      guardUsers(container, 'invite'),
      describeRoute({
        tags: ['Users'],
        summary: 'Send an invitation again',
        description:
          'Resending or renewing an invitation with roles requires full-directory `assignRole` access, including for a different sender.',
        operationId: 'usersResendInvitation',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/invite',
          requiresAll: ['users/view'],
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
        const own = invitation.invitedBy.id === actorOf(context);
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
        if (Object.keys(invitation.roleScopes).length > 0) {
          await requireInvitationRoleAccess(context);
          await requireRoleDelegation(
            container,
            context,
            invitation.roleScopes.app,
          );
        }
        // The inviter's interface language, when the application mounts the i18n middleware.
        const inviterLocale = getRequestLocale(context);
        const result = await users.resendInvitation(invitationId, {
          sendEmail,
          actorId: actorOf(context),
          ...(inviterLocale ? { inviterLocale } : {}),
          origin: new URL(context.req.url).origin,
        });
        return context.json({
          // Failed delivery must not bypass the credential authorization boundary either.
          data: canReturnLink ? result : { ...result, inviteUrl: undefined },
        });
      },
    );
  });

export default usersResendInvitation;
