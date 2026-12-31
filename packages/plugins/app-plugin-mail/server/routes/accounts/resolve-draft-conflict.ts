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
  ResolveDraftConflictInput,
  MailMessageSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailResolveDraftConflict: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/accounts/:accountId/messages/:messageId/resolveDraftConflict',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailResolveDraftConflict',
        'Resolve a draft changed both here and at the Provider',
        { '200': dataResponse(MailMessageSchema) },
        {
          description:
            '`useRemote` takes the Provider version; `keepLocal` overwrites it with the local one.',
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`), the draft is scheduled (`MAIL_DRAFT_SCHEDULED`), or the message has no draft conflict (`MAIL_DRAFT_CONFLICT_NOT_FOUND`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      apiValidator('json', ResolveDraftConflictInput),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        return context.json({
          data: await mail.resolveDraftConflict(operationContext(context), {
            accountId,
            messageId,
            action: context.req.valid('json').action,
          }),
        });
      },
    );
  });

export default mailResolveDraftConflict;
