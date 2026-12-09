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
  MailTemplateSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListTemplates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/templates',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListTemplates',
        "List the caller's templates",
        {
          '200': listResponse(MailTemplateSchema, MailBoundedListMeta),
        },
      ),
      async (context) =>
        context.json(
          boundedList(await mail.listTemplates(operationContext(context))),
        ),
    );
  });

export default mailListTemplates;
