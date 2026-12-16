import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateSignature: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/accounts/:accountId/signatures/:signatureId',
      authentication.required(),
      requireSignInSession(),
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
