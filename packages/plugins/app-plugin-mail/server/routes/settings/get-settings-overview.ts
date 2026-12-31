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
  MAIL_ACCESS,
  MailSettingsOverviewSchema,
  describeMailRoute,
  requireMailAccess,
  readMailSettingsOverview,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailGetSettingsOverview: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const authentication = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsRead;

    return new Hono().onError(handleMailApiError).get(
      '/mail/settings/overview',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailGetSettingsOverview',
        'Get the Mail settings overview',
        { '200': dataResponse(MailSettingsOverviewSchema) },
        {
          description:
            "Every Provider, including configured ones with `enabled: false`, with its capabilities, account counts and its configuration without secrets; account totals; the runtime configuration with where each value comes from; and the `revision` to send back with a change. It never carries a secret: a Provider's `clientSecret` or `password` and the push webhook secret are only reported as set or not.",
          agentReadOptOut:
            'Server addresses, tenants and the deployment’s configuration belong to administrators; the built-in Agent does not read them.',
        },
      ),
      async (context) =>
        context.json({ data: await readMailSettingsOverview(app, context) }),
    );
  });

export default mailGetSettingsOverview;
