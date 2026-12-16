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
  AccountMessageAttachmentParams,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  requireMailAccess,
  attachmentDownloadResponse,
  operationContext,
  attachmentResponse,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDownloadManagedMessageAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.teamView;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/management/accounts/:accountId/messages/:messageId/attachments/:attachmentId',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailDownloadManagedMessageAttachment',
        "Download an attachment of any user's message",
        { '200': attachmentDownloadResponse },
        {
          errors: {
            400: 'The attachment is not available at the Provider (`MAIL_ATTACHMENT_UNAVAILABLE`), attachment storage is not configured (`MAIL_ATTACHMENT_STORAGE_NOT_CONFIGURED`), the account must be reconnected because the mail Provider no longer accepts its authorization (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), or the mail Provider is not configured (`MAIL_PROVIDER_UNAVAILABLE`), cannot download attachments (`MAIL_PROVIDER_OPERATION_UNSUPPORTED`) or rejected the request (`MAIL_PROVIDER_REQUEST_FAILED`).',
            404: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('param', AccountMessageAttachmentParams),
      async (context) => {
        const { accountId, messageId, attachmentId } =
          context.req.valid('param');
        return attachmentResponse(
          await mail.getManagedAttachment(
            operationContext(context),
            accountId,
            messageId,
            attachmentId,
          ),
        );
      },
    );
  });

export default mailDownloadManagedMessageAttachment;
