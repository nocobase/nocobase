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
  MailProviderSchema,
  describeMailRoute,
  requireMailAccess,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListProviders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/providers',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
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
