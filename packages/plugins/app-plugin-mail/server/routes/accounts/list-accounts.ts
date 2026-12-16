import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListAccounts: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/accounts',
      authentication.required(),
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
