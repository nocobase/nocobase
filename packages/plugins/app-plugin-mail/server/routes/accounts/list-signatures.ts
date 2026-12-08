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
  MAIL_ACCESS,
  AccountParams,
  MailBoundedListMeta,
  MailSignatureSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListSignatures: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/accounts/:accountId/signatures',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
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
