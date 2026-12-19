import {
  isApiKeySession,
  scopedApiKeysToken,
} from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorResponse,
  apiErrorResponses,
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
  AcceptedInvitationSchema,
  AcceptInvitationInput,
  handleInvitationTokenError,
  invitationTokenLimit,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

/**
 * `POST /api/users/invitations/accept`: creates the invited account, or joins the signed-in one. Public on purpose:
 * the invitation's token is the credential, and a session is read only to tell whether the invited user is signed in.
 */
const usersAcceptInvitation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const checkToken = invitationTokenLimit();
    const users = container.resolve(userManagementServiceToken);
    const authentication = container.resolve(authenticationToken);
    const securityLogger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('security')
      : undefined;
    return new Hono().onError(handleInvitationTokenError).post(
      '/users/invitations/accept',
      apiRateLimitMiddleware({ max: 60, windowMs: 60000 }),
      authentication.optional(),
      describeRoute({
        tags: ['Users'],
        summary: 'Accept an invitation',
        operationId: 'usersAcceptInvitation',
        // The sign-up page's: accepting creates the account from the invitation link.
        ...cliRoute(false),
        description:
          'The token authorizes only this invitation. Creating an account requires `name` and `password` and accepts an optional `username` for sign-in. An existing account must be signed in as the invited user; its name, username and password remain unchanged.',
        security: [],
        responses: {
          200: dataResponse(AcceptedInvitationSchema),
          429: apiErrorResponse(429),
          400: apiErrorResponse(
            400,
            'The invitation is unknown or closed, the account input is invalid (`INVALID_USERNAME` with a field violation on `username`, `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`), the invited account must sign in (`INVITATION_SIGN_IN_REQUIRED`).',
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
        checkToken(context.req.valid('json').token);
        const auth = context.get('auth');
        if (
          auth &&
          ((await authentication.isScopedSession(auth, context.req.raw)) ||
            isApiKeySession(auth, context.req.raw.headers) ||
            (container.has(scopedApiKeysToken) &&
              (await container
                .resolve(scopedApiKeysToken)
                .credentialScope(auth, context.req.raw))))
        )
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            domain: 'authentication',
            reason: 'SCOPED_KEY_FORBIDDEN',
            message:
              'This endpoint does not accept API keys or scoped credentials.',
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
  });

export default usersAcceptInvitation;
