import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MailAccountSchema,
  MailBoundedListMeta,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListAccounts: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/accounts',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      describeMailRoute(
        'personal',
        'mailListAccounts',
        "List the caller's mail accounts",
        {
          '200': listResponse(MailAccountSchema, MailBoundedListMeta),
        },
      ),
      async (context) =>
        context.json(
          boundedList(await mail.listAccounts(operationContext(context))),
        ),
    );
  });

export default mailListAccounts;
