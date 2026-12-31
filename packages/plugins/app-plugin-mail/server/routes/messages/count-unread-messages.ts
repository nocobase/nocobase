import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  MailUnreadCountSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCountUnreadMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .get(
        '/mail/messages/countUnread',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireMailAccess(access),
        describeMailRoute(
          access,
          'mailCountUnreadMessages',
          "Count the caller's unread messages",
          { '200': dataResponse(MailUnreadCountSchema) },
        ),
        async (context) =>
          context.json({
            data: await mail.getUnreadCount(operationContext(context)),
          }),
      );
  });

export default mailCountUnreadMessages;
