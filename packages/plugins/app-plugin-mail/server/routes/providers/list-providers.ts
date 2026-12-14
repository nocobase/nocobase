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
  MailProviderSchema,
  describeMailRoute,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListProviders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/providers',
      authentication.required(),
      describeMailRoute(
        'personal',
        'mailListProviders',
        'List the configured mail Providers',
        {
          '200': listResponse(MailProviderSchema, MailBoundedListMeta),
        },
      ),
      async (context) => context.json(boundedList(await mail.listProviders())),
    );
  });

export default mailListProviders;
