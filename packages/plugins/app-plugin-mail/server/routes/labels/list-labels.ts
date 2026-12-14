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
  MailLabelSchema,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListLabels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/labels',
      authentication.required(),
      describeMailRoute(
        'personal',
        'mailListLabels',
        "List the caller's labels",
        {
          '200': listResponse(MailLabelSchema, MailBoundedListMeta),
        },
      ),
      async (context) =>
        context.json(
          boundedList(await mail.listLabels(operationContext(context))),
        ),
    );
  });

export default mailListLabels;
