import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  mailServiceToken,
  MAIL_ACCESS,
  MailOutboundAttachmentSchema,
  MAIL_DOMAIN,
  MAX_ATTACHMENT_UPLOAD_BYTES,
  describeMailRoute,
  requireMailAccess,
  attachmentUploadBody,
  operationContext,
  invalidField,
  localized,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUploadAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/attachments',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailUploadAttachment',
        'Upload an attachment for a message being composed',
        {
          '201': dataResponse(
            MailOutboundAttachmentSchema,
            'The file was stored.',
          ),
        },
        {
          description:
            'Uploads one file as `multipart/form-data` with a `file` part. Pass the answered `id` in `attachmentIds` when sending or saving a draft. An upload that is never used expires.',
          errors: {
            400: 'The body has no readable `file` part, or the file is over 25 MiB or has no name (`INVALID_MAIL_REQUEST`), or attachment storage is not configured (`MAIL_ATTACHMENT_STORAGE_NOT_CONFIGURED`).',
            413: 'The upload exceeds 27 MiB.',
            415: 'The body is not `multipart/form-data`.',
          },
          requestBody: attachmentUploadBody,
        },
      ),

      bodyLimit({
        maxSize: MAX_ATTACHMENT_UPLOAD_BYTES,
        onError: (context) =>
          apiErrorHandler(
            new ApiError({
              status: 'INVALID_ARGUMENT',
              reason: 'BODY_TOO_LARGE',
              domain: MAIL_DOMAIN,
              message: `The attachment upload exceeds ${MAX_ATTACHMENT_UPLOAD_BYTES} bytes.`,
              httpStatus: 413,
              ...localized(context, 'errors.invalidRequest'),
            }),
            context,
          ),
      }),
      async (context) => {
        // A multipart body has no JSON schema; its type and file field are validated here.
        const mediaType = (context.req.header('content-type') ?? '')
          .split(';', 1)[0]
          ?.trim()
          .toLowerCase();
        if (mediaType !== 'multipart/form-data') {
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'INVALID_MAIL_REQUEST',
            domain: MAIL_DOMAIN,
            message: 'An attachment upload must be multipart/form-data.',
            httpStatus: 415,
          });
        }
        let form: FormData;
        try {
          form = await context.req.formData();
        } catch (cause) {
          throw invalidField('file', 'A valid multipart body is required.', {
            cause,
          });
        }
        const file = form.get('file');
        if (!(file instanceof File)) {
          throw invalidField('file', 'Mail attachment file is required.');
        }
        return context.json(
          {
            data: await mail.uploadAttachment(operationContext(context), {
              fileName: file.name,
              contentType: file.type || 'application/octet-stream',
              size: file.size,
              stream: file.stream(),
            }),
          },
          201,
        );
      },
    );
  });

export default mailUploadAttachment;
