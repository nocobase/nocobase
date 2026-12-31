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
  AttachmentParams,
  describeMailRoute,
  requireMailAccess,
  attachmentDownloadResponse,
  attachmentDisposition,
  operationContext,
  handleMailApiError,
  safeContentType,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDownloadAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/attachments/:attachmentId',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailDownloadAttachment',
        'Download an uploaded attachment',
        { '200': attachmentDownloadResponse },
        {
          errors: {
            400: 'Attachment storage is not configured (`MAIL_ATTACHMENT_STORAGE_NOT_CONFIGURED`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AttachmentParams),
      async (context) => {
        const content = await mail.getUploadedAttachment(
          operationContext(context),
          context.req.valid('param').attachmentId,
        );
        return new Response(content.stream, {
          headers: {
            'content-type': safeContentType(content.contentType),
            'content-disposition': attachmentDisposition(content.fileName),
            'x-content-type-options': 'nosniff',
            'cache-control': 'private, no-store',
          },
        });
      },
    );
  });

export default mailDownloadAttachment;
