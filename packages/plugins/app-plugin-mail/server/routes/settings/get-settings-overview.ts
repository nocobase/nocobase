import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { type AppIdentityConfig } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  type MailConfig,
  resolveMailOAuthOrigin,
  mailAssemblyInfoToken,
  mailServiceToken,
  buildMailSettingsOverview,
  MAIL_ACCESS,
  MailSettingsOverviewSchema,
  describeMailRoute,
  requireMailAccess,
  configLayers,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailGetSettingsOverview: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config, publicBasePath }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsRead;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/settings/overview',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailGetSettingsOverview',
        'Get the Mail settings overview',
        { '200': dataResponse(MailSettingsOverviewSchema) },
        {
          description:
            'The Providers members can connect with their capabilities and account counts, account totals, and the runtime configuration with where each value comes from. It never carries a secret: the push webhook secret is only reported as configured or not.',
        },
      ),
      async (context) => {
        const mailConfig = config.get<MailConfig>('mail')!;
        const identity = config.get<AppIdentityConfig>('app');
        const [providers, accountCounts] = await Promise.all([
          // Switched-off services too, so the overview shows them as such rather than leaving them out.
          mail.listProviders({ includeDisabled: true }),
          mail.countAccountsByProvider(operationContext(context)),
        ]);
        return context.json({
          data: buildMailSettingsOverview({
            config: mailConfig,
            providers,
            accountCounts,
            origin: resolveMailOAuthOrigin(
              identity?.publicOrigin,
              new URL(context.req.url).origin,
            ),
            publicBasePath,
            credentialVault: container.has(mailAssemblyInfoToken)
              ? container.resolve(mailAssemblyInfoToken).credentialVault
              : 'builtin',
            env: process.env,
            layers: configLayers(config),
          }),
        });
      },
    );
  });

export default mailGetSettingsOverview;
