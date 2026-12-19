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
  MoveMessageInput,
  MailMessageSchema,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailMoveMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/accounts/:accountId/messages/:messageId/move',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailMoveMessage',
        'Move a message to another folder',
        { '200': dataResponse(MailMessageSchema) },
        {
          description:
            'For IMAP, sourceProviderFolderId selects one actual source folder. Omission requires exactly one verified source. MAIL_IMAP_MOVE_SOURCE_REQUIRED rejects ambiguous or stale sources; MAIL_IMAP_MOVE_UNSUPPORTED reports an unsafe server; MAIL_IMAP_MOVE_OUTCOME_UNKNOWN requires mailbox verification and must not be automatically retried. Other providers ignore the optional source.',
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`) or must be reconnected because the mail Provider no longer accepts its authorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), the message is a scheduled or local-only draft (`MAIL_DRAFT_SCHEDULED`, `MAIL_DRAFT_LOCAL_ONLY`), `providerFolderId` names no folder of the account (`MAIL_FOLDER_NOT_FOUND`), or the mail Provider is not configured (`MAIL_PROVIDER_UNAVAILABLE`), cannot move messages (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`), or rejected the move (`MAIL_PROVIDER_REQUEST_FAILED`).',
            404: true,
            413: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      apiValidator('json', MoveMessageInput),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        return context.json({
          data: await mail.moveMessage(operationContext(context), {
            accountId,
            messageId,
            providerFolderId: context.req.valid('json').providerFolderId,
            sourceProviderFolderId:
              context.req.valid('json').sourceProviderFolderId,
          }),
        });
      },
    );
  });

export default mailMoveMessage;
