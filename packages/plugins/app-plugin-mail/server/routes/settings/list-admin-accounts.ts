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
  MailAdminAccountListMeta,
  MailAdminAccountSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  MAIL_DEFAULT_PAGE_SIZE,
  mailAdminAccountStatus,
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
        {
          '200': listResponse(MailAdminAccountSchema, MailAdminAccountListMeta),
        },
        {
          description:
            'Owner, Provider, status and last synchronization of each account, without scopes, folders or messages. With `page` or `pageSize` it returns one page; `meta.statusCounts` counts the accounts matching every other filter by status.',
        },
      ),
      apiValidator('query', AdminAccountsQuery),
      async (context) => {
        const query = context.req.valid('query');
        const accounts = await mail.listAdminAccounts(
          operationContext(context),
          {
            ...(query.provider ? { providerName: query.provider } : {}),
            ...(query.userId ? { userId: query.userId } : {}),
            ...(query.q ? { q: query.q } : {}),
          },
        );
        const statusCounts: Record<string, number> = {};
        for (const account of accounts) {
          const status = mailAdminAccountStatus(account);
          statusCounts[status] = (statusCounts[status] ?? 0) + 1;
        }
        const statuses = query.status?.split(',');
        const matching = statuses
          ? accounts.filter((account) =>
              statuses.includes(mailAdminAccountStatus(account)),
            )
          : accounts;
        if (query.page === undefined && query.pageSize === undefined)
          return context.json({
            data: matching,
            meta: { total: matching.length, statusCounts },
          });
        const page = query.page ?? 1;
        const pageSize = query.pageSize ?? MAIL_DEFAULT_PAGE_SIZE;
        return context.json({
          data: matching.slice((page - 1) * pageSize, page * pageSize),
          meta: { total: matching.length, page, pageSize, statusCounts },
        });
      },
    );
  });

export default mailListAdminAccounts;
