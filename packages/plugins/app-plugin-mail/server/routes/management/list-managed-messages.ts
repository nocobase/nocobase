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
  ManagementMessagesQuery,
  MailMessageSummarySchema,
  MailPageListMeta,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListManagedMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.teamView;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/management/messages',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListManagedMessages',
        "List messages across every member's accounts",
        { '200': listResponse(MailMessageSummarySchema, MailPageListMeta) },
        {
          description:
            '`userId` narrows the list to one member, `participant` to an address or `@domain`.',
        },
      ),
      apiValidator('query', ManagementMessagesQuery),
      async (context) => {
        const query = context.req.valid('query');
        const result = await mail.listManagedMessages(
          operationContext(context),
          {
            accountIds: query.accountId ? [query.accountId] : undefined,
            folderIds: query.folderId ? [query.folderId] : undefined,
            query: query.q,
            participant: query.participant,
            offset: (query.page - 1) * query.pageSize,
            limit: query.pageSize,
            withTotal: true,
            unread: query.unread,
            starred: query.starred,
          },
          query.userId,
        );
        return context.json({
          data: result.items,
          meta: {
            page: query.page,
            pageSize: query.pageSize,
            total: result.total ?? result.items.length,
          },
        });
      },
    );
  });

export default mailListManagedMessages;
