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
  AdminAccountsQuery,
  MailBoundedListMeta,
  MailAdminAccountSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListAdminAccounts: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsRead;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/settings/accounts',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListAdminAccounts',
        "List every member's mail accounts for the Mail settings page",
        { '200': listResponse(MailAdminAccountSchema, MailBoundedListMeta) },
        {
          description:
            'Owner, Provider, status and last synchronization of each account, without scopes, folders or messages.',
        },
      ),
      apiValidator('query', AdminAccountsQuery),
      async (context) => {
        const query = context.req.valid('query');
        return context.json(
          boundedList(
            await mail.listAdminAccounts(operationContext(context), {
              ...(query.status ? { statuses: query.status.split(',') } : {}),
              ...(query.provider ? { providerName: query.provider } : {}),
              ...(query.userId ? { userId: query.userId } : {}),
              ...(query.q ? { q: query.q } : {}),
            }),
          ),
        );
      },
    );
  });

export default mailListAdminAccounts;
