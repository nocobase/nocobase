import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  AccountParams,
  MailBoundedListMeta,
  MailSignatureSchema,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListSignatures: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/accounts/:accountId/signatures',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      describeMailRoute(
        'personal',
        'mailListSignatures',
        "List an account's signatures",
        { '200': listResponse(MailSignatureSchema, MailBoundedListMeta) },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AccountParams),
      async (context) =>
        context.json(
          boundedList(
            await mail.listSignatures(
              operationContext(context),
              context.req.valid('param').accountId,
            ),
          ),
        ),
    );
  });

export default mailListSignatures;
