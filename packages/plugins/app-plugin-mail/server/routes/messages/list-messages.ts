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
  MailCursorListMeta,
  MailMessageSummarySchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  cursorMeta,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/messages',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListMessages',
        "List the caller's messages",
        { '200': listResponse(MailMessageSummarySchema, MailCursorListMeta) },
        {
          description:
            'Filters by account, folder (including the virtual folders), label, conversation, search text, participant, unread and starred. Paged by `pageToken`. Participant filtering does not trim full threads or their conversation counts.',
          errors: {
            400: '`pageToken` is not a token this list answered (`INVALID_MAIL_REQUEST`).',
          },
        },
      ),
      apiValidator('query', MessagesQuery),
      async (context) => {
        const query = context.req.valid('query');
        const page = await mail.listMessages(operationContext(context), {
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

export default mailListMessages;
