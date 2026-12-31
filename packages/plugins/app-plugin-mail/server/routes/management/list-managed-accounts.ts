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
  MAIL_ACCESS,
  MailBoundedListMeta,
  MailTeamAccountSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListManagedAccounts: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.teamView;
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .get(
        '/mail/management/accounts',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireMailAccess(access),
        describeMailRoute(
          access,
          'mailListManagedAccounts',
          "List every member's mail accounts for Team mail",
          { '200': listResponse(MailTeamAccountSchema, MailBoundedListMeta) },
          { description: 'Owner and address of each account, for filtering.' },
        ),
        async (context) =>
          context.json(
            boundedList(await mail.listTeamAccounts(operationContext(context))),
          ),
      );
  });

export default mailListManagedAccounts;
