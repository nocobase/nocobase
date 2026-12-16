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
  SendMessageInput,
  MailSubmissionSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailSendMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.send;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/messages/send',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailSendMessage',
        'Send a message',
        { '200': dataResponse(MailSubmissionSchema) },
        {
          description:
            'Hands the message to the outbox, or schedules it when `scheduledAt` is given. Repeating a request with the same `idempotencyKey` answers the same submission.',
          errors: {
            400: 'The account, sending identity, signature, draft, related message or an attachment the body names does not exist (`MAIL_*_NOT_FOUND`), the account is not active (`MAIL_ACCOUNT_INACTIVE`), the draft is scheduled (`MAIL_DRAFT_SCHEDULED`), attachment storage is not configured (`MAIL_ATTACHMENT_STORAGE_NOT_CONFIGURED`), or the message is otherwise invalid, such as attachments over 25 MiB in total or a `scheduledAt` in the past (`INVALID_MAIL_REQUEST`).',
            409: 'The idempotency key was used for a different request, or the draft revision is outdated.',
            413: true,
          },
        },
      ),
      apiValidator('json', SendMessageInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json({
          data: await mail.sendMessage(operationContext(context), {
            ...input,
            subject: input.subject ?? '',
            text: input.text ?? '',
            html: input.html,
          }),
        });
      },
    );
  });

export default mailSendMessage;
