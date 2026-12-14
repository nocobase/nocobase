import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  AccountMessageParams,
  DeleteMessageQuery,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).delete(
      '/mail/accounts/:accountId/messages/:messageId',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailDeleteMessage',
        'Delete a message',
        { '204': emptyResponse() },
        {
          description:
            'Moves the message to the trash, or deletes it at the Provider when `permanently` is `true`. For IMAP soft deletion, sourceProviderFolderId selects the actual source folder. Omission is compatible only with one verified source; ambiguous sources, missing Trash, unsafe server capabilities and uncertain outcomes return explicit MAIL_IMAP_MOVE_* or MAIL_IMAP_TRASH_NOT_FOUND reasons. Never automatically retry an uncertain move.',
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`) or must be reconnected because the mail Provider no longer accepts its authorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), the draft is scheduled (`MAIL_DRAFT_SCHEDULED`), or the mail Provider is not configured (`MAIL_PROVIDER_UNAVAILABLE`), cannot delete messages (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`), or rejected the request (`MAIL_PROVIDER_REQUEST_FAILED`).',
            404: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      apiValidator('query', DeleteMessageQuery),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        await mail.deleteMessage(operationContext(context), {
          accountId,
          messageId,
          permanently: context.req.valid('query').permanently,
          sourceProviderFolderId:
            context.req.valid('query').sourceProviderFolderId,
        });
        return context.body(null, 204);
      },
    );
  });

export default mailDeleteMessage;
