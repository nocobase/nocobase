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
  MailBoundedListMeta,
  MailTemplateSchema,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListTemplates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/templates',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      describeMailRoute(
        'personal',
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
