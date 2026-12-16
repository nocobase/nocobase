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
import { z } from 'zod';
import {
  mailServiceToken,
  MAIL_ACCESS,
  SendBulkInput,
  MailSubmissionSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailSendBulkMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.send;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/messages/sendBulk',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailSendBulkMessages',
        'Send one message to each recipient separately',
        {
          '200': dataResponse(
            z.array(MailSubmissionSchema),
            'One submission per recipient.',
          ),
        },
        {
          description:
            'Each recipient receives an individual copy and cannot see the others.',
          errors: {
            400: 'The account, sending identity, signature, draft, related message or an attachment the body names does not exist (`MAIL_*_NOT_FOUND`), the account is not active (`MAIL_ACCOUNT_INACTIVE`), the draft is scheduled (`MAIL_DRAFT_SCHEDULED`), attachment storage is not configured (`MAIL_ATTACHMENT_STORAGE_NOT_CONFIGURED`), or the request is otherwise invalid, such as an `idempotencyKey` used for a different draft or recipient count (`INVALID_MAIL_REQUEST`).',
            409: 'The idempotency key was used for a different request.',
            413: true,
          },
        },
      ),
      apiValidator('json', SendBulkInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json({
          data: await mail.sendBulk(operationContext(context), {
            ...input,
            subject: input.subject ?? '',
            text: input.text ?? '',
            html: input.html,
            forwardBodyIncluded: input.forwardBodyIncluded === true,
          }),
        });
      },
    );
  });

export default mailSendBulkMessages;
