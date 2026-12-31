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
  AccountParams,
  SaveSignatureInput,
  MailSignatureSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateSignature: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/accounts/:accountId/signatures',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailCreateSignature',
        'Create a signature',
        { '201': dataResponse(MailSignatureSchema) },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', AccountParams),
      apiValidator('json', SaveSignatureInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json(
          {
            data: await mail.saveSignature(operationContext(context), {
              accountId: context.req.valid('param').accountId,
              name: input.name,
              text: input.text ?? '',
              html: input.html,
              isDefault: input.isDefault,
            }),
          },
          201,
        );
      },
    );
  });

export default mailCreateSignature;
