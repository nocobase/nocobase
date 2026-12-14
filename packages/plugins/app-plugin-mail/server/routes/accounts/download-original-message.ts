import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  AccountMessageParams,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  attachmentResponse,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDownloadOriginalMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/accounts/:accountId/messages/:messageId/original',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailDownloadOriginalMessage',
        'Download the original MIME of one message',
        {
          '200': {
            description:
              'The complete provider-supplied MIME, with an attachment disposition naming the .eml file.',
            content: {
              'message/rfc822': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          },
        },
        {
          cli: false,
          description:
            'Requires ownership of the message and account. The MIME may be at most 40 MiB. A failure after streaming begins interrupts the download.',
          errors: {
            400: 'The account is inactive (`MAIL_ACCOUNT_INACTIVE`), requires reauthorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), or the original is unsupported (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`) or too large (`MAIL_ORIGINAL_TOO_LARGE`).',
            404: 'The account or message could not be found, or the original is no longer available at the provider (`MAIL_ORIGINAL_NOT_FOUND`).',
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        const response = attachmentResponse(
          await mail.getOriginalMessage(
            operationContext(context),
            accountId,
            messageId,
          ),
        );
        response.headers.set('cache-control', 'private, no-store');
        return response;
      },
    );
  });

export default mailDownloadOriginalMessage;
