import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleUsersApiError,
  InvitationsMeta,
  requireSignIn,
  guardUsers,
  UserInvitationSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/** `GET /api/users/invitations`: the pending and expired invitations. */
const usersListInvitations: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleUsersApiError).get(
      '/users/invitations',
      requireSignIn(container, { scopedKeys: true }),
      guardUsers(container, 'invite'),
      describeRoute({
        tags: ['Users'],
        summary: 'List pending and expired invitations',
        operationId: 'usersListInvitations',
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'users/invite',
          requiresAll: ['users/view'],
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
        // Older clients use an empty object to decide whether they can request a link.
        const data = (await users.listInvitations()).map((invitation) => ({
          ...invitation,
          data: Object.keys(invitation.data).length ? { redacted: true } : {},
        }));
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default usersListInvitations;
