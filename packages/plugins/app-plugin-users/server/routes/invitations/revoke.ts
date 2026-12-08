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
  handleUsersApiError,
  InvitationParams,
  requireSignIn,
  requireUserPermission,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `DELETE /api/users/invitations/{invitationId}`: revokes an invitation, so its link stops working. */
const usersRevokeInvitation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).delete(
      '/users/invitations/:invitationId',
      requireSignIn(container),
      requireUserPermission('invite', '*'),
      describeRoute({
        tags: ['Users'],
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
  });

export default usersRevokeInvitation;
