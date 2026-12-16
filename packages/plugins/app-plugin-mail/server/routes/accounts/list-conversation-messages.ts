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
  AccountConversationParams,
  ConversationMessagesQuery,
  MailCursorListMeta,
  MailMessageSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  cursorMeta,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListConversationMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/accounts/:accountId/conversations/:conversationId/messages',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListConversationMessages',
        'List the messages of a conversation',
        { '200': listResponse(MailMessageSchema, MailCursorListMeta) },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`), or `pageToken` is not a token this list answered (`INVALID_MAIL_REQUEST`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AccountConversationParams),
      apiValidator('query', ConversationMessagesQuery),
      async (context) => {
        const { accountId, conversationId } = context.req.valid('param');
        const query = context.req.valid('query');
        const page = await mail.listConversationMessages(
          operationContext(context),
          accountId,
          conversationId,
          { cursor: query.pageToken, limit: query.pageSize },
        );
        return context.json({ data: page.items, meta: cursorMeta(page) });
      },
    );
  });

export default mailListConversationMessages;
