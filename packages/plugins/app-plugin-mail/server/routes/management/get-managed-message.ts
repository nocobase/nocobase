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
  describeMailRoute,
  requireMailAccess,
  operationContext,
  messageNotFound,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailGetManagedMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.teamView;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/management/accounts/:accountId/messages/:messageId',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailGetManagedMessage',
        "Get a message of any user's account",
        { '200': dataResponse(MailMessageSchema) },
        {
          description: "Reading a member's message here does not mark it read.",
          errors: { 404: true },
        },
      ),
      apiValidator('param', AccountMessageParams),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        const message = await mail.getManagedMessage(
          operationContext(context),
          accountId,
          messageId,
        );
        if (!message) throw messageNotFound(context);
        return context.json({ data: message });
      },
    );
  });

export default mailGetManagedMessage;
