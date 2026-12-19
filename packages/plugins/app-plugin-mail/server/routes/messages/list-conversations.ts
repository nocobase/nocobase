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
  MessagesQuery,
  MailConversationListMeta,
  MailConversationSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  cursorMeta,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListConversations: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/conversations',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListConversations',
        "List the caller's conversations",
        {
          '200': listResponse(MailConversationSchema, MailConversationListMeta),
        },
        {
          description:
            'The rows of the Mail list: one per conversation with a message matching the filters, and one per matching draft or message outside a conversation, newest first. Takes the filters of `mailListMessages`; each conversation carries all of its matching messages, so it appears on one page only. Paged by `pageToken`.',
          errors: {
            400: '`pageToken` is not a token this list answered (`INVALID_MAIL_REQUEST`).',
          },
        },
      ),
      apiValidator('query', MessagesQuery),
      async (context) => {
        const query = context.req.valid('query');
        const page = await mail.listConversations(operationContext(context), {
          accountIds: query.accountId ? [query.accountId] : undefined,
          folderIds: query.folderId ? [query.folderId] : undefined,
          labelIds: query.labelId ? [query.labelId] : undefined,
          conversationId: query.conversationId,
          query: query.q,
          participant: query.participant,
          cursor: query.pageToken,
          limit: query.pageSize,
          withTotal: true,
          unread: query.unread,
          starred: query.starred,
        });
        return context.json({ data: page.items, meta: cursorMeta(page) });
      },
    );
  });

export default mailListConversations;
