import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  SignatureParams,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteSignature: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).delete(
      '/me/mail/accounts/:accountId/signatures/:signatureId',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      describeMailRoute(
        'session',
        'mailDeleteSignature',
        'Delete a signature',
        { '204': emptyResponse() },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
          },
        },
      ),
      apiValidator('param', SignatureParams),
      async (context) => {
        const { accountId, signatureId } = context.req.valid('param');
        await mail.deleteSignature(
          operationContext(context),
          accountId,
          signatureId,
        );
        return context.body(null, 204);
      },
    );
  });

export default mailDeleteSignature;
