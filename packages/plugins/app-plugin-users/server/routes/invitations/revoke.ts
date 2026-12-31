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
  describeInvitationAudit,
  handleUsersApiError,
  InvitationParams,
  logUserSecurityEvent,
  requireSignIn,
  guardUsers,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `DELETE /api/users/invitations/{invitationId}`: revokes an invitation, so its link stops working. */
const usersRevokeInvitation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).delete(
      '/users/invitations/:invitationId',
      requireSignIn(container, { scopedKeys: true }),
      describeInvitationAudit('revokeInvitation'),
      guardUsers(container, 'invite'),
      describeRoute({
        tags: ['Users'],
        summary: 'Revoke an invitation',
        operationId: 'usersRevokeInvitation',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/invite',
          requiresAll: ['users/view'],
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
        const { invitationId } = context.req.valid('param');
        await users.revokeInvitation(invitationId);
        const actorId = actorOf(context);
        logUserSecurityEvent(
          container,
          context,
          'user.invitation.revoke',
          actorId,
          { invitationId },
        );
        return context.body(null, 204);
      },
    );
  });

export default usersRevokeInvitation;
