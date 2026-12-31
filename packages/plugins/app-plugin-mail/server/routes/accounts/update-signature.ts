import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  SignatureParams,
  UpdateSignatureInput,
  MailSignatureSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateSignature: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/accounts/:accountId/signatures/:signatureId',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailUpdateSignature',
        'Update a signature',
        { '200': dataResponse(MailSignatureSchema) },
        {
          description: 'Omitted fields keep their stored values.',
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', SignatureParams),
      apiValidator('json', UpdateSignatureInput),
      async (context) => {
        const { accountId, signatureId } = context.req.valid('param');
        return context.json({
          data: await mail.updateSignature(operationContext(context), {
            ...context.req.valid('json'),
            id: signatureId,
            accountId,
          }),
        });
      },
    );
  });

export default mailUpdateSignature;
