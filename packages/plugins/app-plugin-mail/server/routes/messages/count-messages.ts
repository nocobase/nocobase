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
  CountMessagesQuery,
  MailMessageCountSchema,
  describeMailRoute,
  requireMailAccess,
  messageFilter,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCountMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/messages/count',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailCountMessages',
        "Count the caller's messages",
        { '200': dataResponse(MailMessageCountSchema) },
        {
          description:
            'Takes the filters of `mailListMessages` and answers the number of messages that list has.',
        },
      ),
      apiValidator('query', CountMessagesQuery),
      async (context) =>
        context.json({
          data: await mail.countMessages(
            operationContext(context),
            messageFilter(context.req.valid('query')),
          ),
        }),
    );
  });

export default mailCountMessages;
