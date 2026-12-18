import { describeAudit } from '@nocobase/audit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiValidator,
  apiRateLimitMiddleware,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  handleInvitationTokenError,
  invitationTokenLimit,
  InvitationTokenInput,
  PublicUserInvitationSchema,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/**
 * `POST /api/users/invitations/lookup`: what an invitation link's token opens. Public on purpose: the invitee has no
 * account yet, and the token is the credential. It travels in the body so request logs never record it.
 */
const usersLookupInvitation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const checkToken = invitationTokenLimit();
    const users = container.resolve(userManagementServiceToken);
    return new Hono().onError(handleInvitationTokenError).post(
      '/users/invitations/lookup',
      apiRateLimitMiddleware({ max: 60, windowMs: 60000 }),
      describeAudit(false),
      describeRoute({
        tags: ['Users'],
        summary: 'Look up an invitation by its token',
        operationId: 'usersLookupInvitation',
        // The sign-up page's: the invitation link's token is the credential.
        ...cliRoute(false),
        description:
          'Public: the token from the invitation link is the credential. An unknown token is `400` with `INVITATION_NOT_FOUND` on `token`.',
        security: [],
        responses: {
          200: dataResponse(PublicUserInvitationSchema),
          429: apiErrorResponse(429),
          400: apiErrorResponse(
            400,
            'The invitation has expired, been accepted or been revoked (`INVITATION_EXPIRED`, `INVITATION_ACCEPTED`, `INVITATION_REVOKED`).',
          ),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('json', InvitationTokenInput),
      async (context) => {
        checkToken(context.req.valid('json').token);
        return context.json({
          data: await users.lookupInvitation(context.req.valid('json').token),
        });
      },
    );
  });

export default usersLookupInvitation;
