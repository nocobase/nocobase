import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListTemplates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/templates',
      authentication.required(),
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
