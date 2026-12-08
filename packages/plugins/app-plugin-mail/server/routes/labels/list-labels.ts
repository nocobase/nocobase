import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  MailBoundedListMeta,
  MailLabelSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListLabels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/labels',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(access, 'mailListLabels', "List the caller's labels", {
        '200': listResponse(MailLabelSchema, MailBoundedListMeta),
      }),
      async (context) =>
        context.json(
          boundedList(await mail.listLabels(operationContext(context))),
        ),
    );
  });

export default mailListLabels;
