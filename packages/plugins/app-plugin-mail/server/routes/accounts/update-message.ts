import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  AccountMessageParams,
  UpdateMessageInput,
  MailMessageSchema,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/mail/accounts/:accountId/messages/:messageId',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailUpdateMessage',
        'Mark a message read or starred, or change its note',
        { '200': dataResponse(MailMessageSchema) },
        {
          description:
            '`read` and `starred` are synchronized to the Provider; `note` and `todo` stay in NocoBase.',
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`) or must be reconnected because the mail Provider no longer accepts its authorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), or the mail Provider is not configured (`MAIL_PROVIDER_UNAVAILABLE`), cannot change read or starred state (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`), or rejected the change (`MAIL_PROVIDER_REQUEST_FAILED`).',
            404: true,
            413: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      apiValidator('json', UpdateMessageInput),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        const input = context.req.valid('json');
        return context.json({
          data: await mail.updateMessage(operationContext(context), {
            accountId,
            messageId,
            read: input.read,
            starred: input.starred,
            note: input.note,
            todo: input.todo,
          }),
        });
      },
    );
  });

export default mailUpdateMessage;
