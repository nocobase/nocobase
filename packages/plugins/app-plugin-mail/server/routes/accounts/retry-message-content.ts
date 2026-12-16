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
  MailMessageSchema,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailRetryMessageContent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/accounts/:accountId/messages/:messageId/retryContent',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailRetryMessageContent',
        'Download the body of a message again',
        { '200': dataResponse(MailMessageSchema) },
        {
          description:
            'For a message whose `contentStatus` is `deferred` or `failed`.',
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`) or must be reconnected because the mail Provider no longer accepts its authorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), or the mail Provider is not configured (`MAIL_PROVIDER_UNAVAILABLE`), cannot load message content (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`), or rejected the request (`MAIL_PROVIDER_REQUEST_FAILED`).',
            404: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        return context.json({
          data: await mail.retryMessageContent(
            operationContext(context),
            accountId,
            messageId,
          ),
        });
      },
    );
  });

export default mailRetryMessageContent;
