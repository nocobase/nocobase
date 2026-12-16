import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  MailIdentitySchema,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListIdentities: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/accounts/:accountId/identities',
      authentication.required(),
      describeMailRoute(
        'personal',
        'mailListIdentities',
        'List the addresses an account can send from',
        { '200': listResponse(MailIdentitySchema, MailBoundedListMeta) },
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
            await mail.listIdentities(
              operationContext(context),
              context.req.valid('param').accountId,
            ),
          ),
        ),
    );
  });

export default mailListIdentities;
