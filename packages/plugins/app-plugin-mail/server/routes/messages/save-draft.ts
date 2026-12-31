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
  SaveDraftInput,
  MailMessageSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailSaveDraft: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/messages/saveDraft',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailSaveDraft',
        'Create or replace a draft',
        { '200': dataResponse(MailMessageSchema) },
        {
          description:
            'Replaces the draft named by `draftMessageId` or `draftKey`, or creates one.',
          errors: {
            400: 'The account, sending identity, draft, related message or an attachment the body names does not exist (`MAIL_*_NOT_FOUND`), the account is not active (`MAIL_ACCOUNT_INACTIVE`), the draft is scheduled (`MAIL_DRAFT_SCHEDULED`), or the draft is otherwise invalid, such as both a reply and a forward (`INVALID_MAIL_REQUEST`).',
            409: 'The idempotency key was used for a different request, or `draftRevision` is not newer than the stored draft.',
            413: true,
          },
        },
      ),
      apiValidator('json', SaveDraftInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json({
          data: await mail.saveDraft(operationContext(context), {
            ...input,
            to: input.to ?? [],
            subject: input.subject ?? '',
            text: input.text ?? '',
            html: input.html,
          }),
        });
      },
    );
  });

export default mailSaveDraft;
